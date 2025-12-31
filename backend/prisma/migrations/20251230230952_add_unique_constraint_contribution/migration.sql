-- CreateIndex
CREATE UNIQUE INDEX "contributions_userId_monthIndex_isProjected_key" ON "contributions"("userId", "monthIndex", "isProjected");
