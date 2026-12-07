-- "Not analyzed" placeholders pin a broken reader result, not an image
-- description. The reader no longer caches them; remove the ones written by
-- older builds so a newly configured vision model re-reads those images.
DELETE FROM image_descriptions WHERE description LIKE '[Image not analyzed:%';
