-- Atelier Nord has its emails fetched, and writes its proposals on demand (automation 'none'): a member
-- asks for them, and none is filed. Its key is the test key of the stack's stand-in for the language model
-- (world/llm), sealed with the APP_SECRET of software/saras/env/test.env: it opens nothing else.
UPDATE organizations
   SET openrouter_key_enc = 'mNQr0qh66aKp5TdV2EhQ8gTIncz/71xie7kjYcBo8yfgZ/JPWyi2vJ29ln9ePvE='
 WHERE id = 1001;
