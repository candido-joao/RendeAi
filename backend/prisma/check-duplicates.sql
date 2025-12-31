-- Check for duplicate contributions
SELECT 
  "userId", 
  "monthIndex", 
  "isProjected", 
  COUNT(*) as count
FROM "contributions"
GROUP BY "userId", "monthIndex", "isProjected"
HAVING COUNT(*) > 1;

-- If duplicates exist, this will show the details
-- SELECT * FROM "contributions" 
-- WHERE ("userId", "monthIndex", "isProjected") IN (
--   SELECT "userId", "monthIndex", "isProjected"
--   FROM "contributions"
--   GROUP BY "userId", "monthIndex", "isProjected"
--   HAVING COUNT(*) > 1
-- )
-- ORDER BY "userId", "monthIndex", "createdAt";

-- To remove duplicates keeping only the first one:
-- DELETE FROM "contributions" a USING (
--   SELECT MIN(id) as id, "userId", "monthIndex", "isProjected"
--   FROM "contributions" 
--   GROUP BY "userId", "monthIndex", "isProjected"
--   HAVING COUNT(*) > 1
-- ) b
-- WHERE a."userId" = b."userId" 
--   AND a."monthIndex" = b."monthIndex"
--   AND a."isProjected" = b."isProjected"
--   AND a.id <> b.id;
