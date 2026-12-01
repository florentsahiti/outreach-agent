-- CreateIndex
CREATE INDEX "Post_source_authorHandle_idx" ON "Post"("source", "authorHandle");

-- CreateIndex
CREATE INDEX "Post_reviewedById_idx" ON "Post"("reviewedById");

-- CreateIndex
CREATE INDEX "Post_contactedById_idx" ON "Post"("contactedById");

-- CreateIndex
CREATE INDEX "Post_repliedById_idx" ON "Post"("repliedById");

-- CreateIndex
CREATE INDEX "Post_closedById_idx" ON "Post"("closedById");
