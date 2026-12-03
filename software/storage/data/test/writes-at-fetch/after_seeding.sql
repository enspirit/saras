-- Atelier Nord writes a proposal for each email to handle when its mailbox is fetched, and keeps
-- no proposal filed in the mailbox (automation 'draft'). Its key is the test key of the stack's
-- stand-in for the language model (world/llm), sealed with the APP_SECRET of software/saras/env/test.env:
-- it opens nothing else.
UPDATE organizations
   SET automation = 'draft',
       openrouter_key_enc = 'mNQr0qh66aKp5TdV2EhQ8gTIncz/71xie7kjYcBo8yfgZ/JPWyi2vJ29ln9ePvE='
 WHERE id = 1001;
