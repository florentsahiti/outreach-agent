import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keywordToHashtag, mapStatus, mastodonAdapter, stripHtml } from "@/lib/sources/mastodon";

// A Mastodon status as the API returns it (only the fields we read, plus some we ignore).
function status(overrides: Record<string, unknown> = {}) {
  return {
    id: "111",
    uri: "https://mastodon.social/users/alice/statuses/111",
    url: "https://mastodon.social/@alice/111",
    created_at: "2026-11-29T10:00:00.000Z",
    content:
      '<p>We got the keys today! <a href="https://mastodon.social/tags/newhome">#<span>newhome</span></a></p>',
    visibility: "public",
    language: "en",
    reblog: null,
    favourites_count: 3,
    account: { acct: "alice", display_name: "Alice ", url: "https://mastodon.social/@alice" },
    ...overrides,
  };
}

describe("keywordToHashtag", () => {
  it.each([
    ["#NewHomeowner", "newhomeowner"],
    ["new baby", "newbaby"],
    ["first-time dad", "firsttimedad"],
    ["my mom passed away", null], // too long to be a hashtag
    ["  #  ", null],
  ])("%s -> %s", (keyword, expected) => {
    expect(keywordToHashtag(keyword)).toBe(expected);
  });
});

describe("stripHtml", () => {
  it("turns paragraphs and line breaks into newlines and removes tags", () => {
    expect(stripHtml("<p>One</p><p>Two<br />Three</p>")).toBe("One\n\nTwo\nThree");
  });

  it("decodes entities, &amp; last", () => {
    expect(stripHtml("<p>Tom &amp; Jerry &lt;3 &#39;hi&#39; &#x1F600; &amp;lt;</p>")).toBe(
      "Tom & Jerry <3 'hi' 😀 &lt;",
    );
  });

  it("drops the hidden parts of links", () => {
    expect(
      stripHtml(
        '<a href="https://x.com"><span class="invisible">https://</span><span>x.com</span></a>',
      ),
    ).toBe("x.com");
  });
});

describe("mapStatus", () => {
  it("maps a public post to a RawPost", () => {
    expect(mapStatus(status(), "mastodon.social")).toEqual({
      source: "mastodon",
      externalId: "https://mastodon.social/users/alice/statuses/111",
      url: "https://mastodon.social/@alice/111",
      authorHandle: "alice@mastodon.social", // local account: the instance is added
      authorName: "Alice",
      text: "We got the keys today! #newhome",
      postedAt: new Date("2026-11-29T10:00:00.000Z"),
    });
  });

  it("keeps the full handle of accounts on other servers", () => {
    const post = mapStatus(
      status({ account: { acct: "bob@other.example", display_name: "", url: "x" } }),
      "mastodon.social",
    );
    expect(post?.authorHandle).toBe("bob@other.example");
    expect(post?.authorName).toBeNull();
  });

  it.each([
    ["boosts", { reblog: { id: "1" } }],
    ["non-public posts", { visibility: "unlisted" }],
    ["other languages", { language: "de" }],
    ["empty posts", { content: "<p> </p>" }],
    ["invalid dates", { created_at: "not a date" }],
  ])("skips %s", (_, overrides) => {
    expect(mapStatus(status(overrides), "mastodon.social")).toBeNull();
  });
});

describe("mastodonAdapter.search (mocked API)", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("MASTODON_INSTANCE", "https://mastodon.example/");
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    fetchMock.mockReset();
  });

  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

  it("calls the hashtag timeline for each keyword and maps the results", async () => {
    fetchMock.mockResolvedValueOnce(ok([status()]));

    const posts = await mastodonAdapter.search(["#NewHome"], { limit: 10 });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://mastodon.example/api/v1/timelines/tag/newhome?limit=10",
    );
    expect(posts).toHaveLength(1);
    expect(posts[0].authorHandle).toBe("alice@mastodon.example");
  });

  it("caps the limit at 40, the API maximum", async () => {
    fetchMock.mockResolvedValueOnce(ok([]));
    await mastodonAdapter.search(["newhome"], { limit: 100 });
    expect(String(fetchMock.mock.calls[0][0])).toContain("limit=40");
  });

  it("dedupes a post found under two hashtags and skips malformed items", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([status(), { nonsense: true }]))
      .mockResolvedValueOnce(ok([status()]));
    const posts = await mastodonAdapter.search(["newhome", "new baby"], { limit: 10 });
    expect(posts).toHaveLength(1);
  });

  it("keeps the results of hashtags that worked when one fails", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("oops", { status: 500 }))
      .mockResolvedValueOnce(ok([status()]));
    const posts = await mastodonAdapter.search(["newhome", "newbaby"], { limit: 10 });
    expect(posts).toHaveLength(1);
  });

  it("throws when every hashtag failed, so the registry can fall back", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));
    await expect(mastodonAdapter.search(["newhome", "newbaby"], { limit: 10 })).rejects.toThrow(
      "Mastodon search failed for every hashtag",
    );
  });

  it("returns nothing, without calling the API, when no keyword is hashtag-shaped", async () => {
    await expect(mastodonAdapter.search(["my mom passed away"], { limit: 10 })).resolves.toEqual(
      [],
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
