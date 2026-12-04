-- The password of the mailbox of the stack was changed since Atelier Nord connected it: the
-- credentials the organisation holds name the same servers and the same user, with the password
-- the mailbox had, which its servers now refuse. Nobody renewed them yet. Sealed with the
-- APP_SECRET of software/saras/env/test.env: they open nothing, there or anywhere else.
UPDATE accounts
   SET config_enc = 'gFod+eEBKqRpHLSbfvEXPdTPv2t+8XoqOhIYjpiKaXNJaYTq/giYyNqcmgcr1Yl9UDdocTLgEP3XybP6z4hux5K2dSBqKofmJyTj8X6TKnGatCFBX5ayY0zDGCi7a+1vbLIoBllGY07nghLS8ScGTsns0ynL4uVLMU/Ga7BOk6N137gJyNZ5zUusIx3uO2blKKBI+egFE08KwoGBLWdXAMarR22DXBjZa4VFD7AVrBlC+/szVX10NUR8hKPd/2eGst0210lnqgfzcj4eG4WvWdkW14dfUWW6kYsDhB7+mP1YT/0rNB64RQQ='
 WHERE id = 1001;
