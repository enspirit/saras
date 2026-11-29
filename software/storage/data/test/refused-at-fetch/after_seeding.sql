-- As test/writes-at-fetch, with a model that no provider of which keeps nothing serves: the
-- stand-in refuses it as OpenRouter does, so the proposals of a fetch cannot be written.
UPDATE organizations SET model = 'nozdr/model' WHERE id = 1001;
