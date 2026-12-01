import { redirect } from "next/navigation";

// There is no marketing page: "/" opens the app. Logged-out visitors are sent on to /login
// by the proxy and the (app) layout, so the first thing anyone sees is the login screen.
export default function Home() {
  redirect("/leads");
}
