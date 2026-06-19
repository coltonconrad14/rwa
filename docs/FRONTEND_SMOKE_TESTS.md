# Frontend Smoke Tests

Use this checklist after UI changes to validate core MVP behavior quickly.

## Marketplace Saved Searches

1. Open `/marketplace` and apply filters (`q`, category, price range, sort).
2. Save the search with a custom label.
3. Verify the chip appears under filters.
4. Refresh the page and confirm the chip is still present.
5. Open `/dashboard` and `/dashboard/profile` and confirm quick-apply chips match.
6. Click a quick-apply chip and verify query params are applied in marketplace filters.
7. Delete one saved search and verify it disappears from marketplace and dashboard/profile.

## Forum Threads and Moderation

1. Open `/forum` while authenticated.
2. Create a new forum post and verify it appears at the top.
3. Add a reply to the post and verify reply thread count updates.
4. As non-admin/non-moderator, confirm moderation buttons are hidden.
5. As admin or moderator, archive the post and verify archived badge appears.
6. Restore the same post and verify reply composer is available again.
7. Delete a post and confirm it is removed from the feed.

## Property AR/VR Experience

1. Open any listing detail page at `/property/:id`.
2. Verify the AR and VR section renders.
3. If listing has `tour360Url`, verify the iframe loads and external open action works.
4. If listing has `vrSceneUrl`, verify VR scene link appears and opens.
5. If listing has `arModelUrl`, verify AR model action appears.
6. If no URLs are present, confirm fallback placeholder actions are still visible.
