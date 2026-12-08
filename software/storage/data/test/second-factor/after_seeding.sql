-- A second factor, which the stack under the suites does not require and so no row of test/base
-- holds. It runs after the hook of test/base: everybody is still signed in by the session it
-- gave them.

-- Milo has a second factor: a secret for his authenticator app, sealed with the APP_SECRET of
-- software/saras/env/test.env (it opens nothing, there or anywhere else), and two recovery codes
-- the suite knows (tests/operations/specification/world.yml), kept as their hashes: a code is
-- matched with its dash and its capitals taken away.
UPDATE users
   SET totp_secret_enc = 'bm+kO9RRO+UMDPYSNfLlbCcAZ083TvVLYwzhUUEPDBPUDdLAHfxWoNuzMNpA9GXzWhIRBaEyusBR28IQ7Qw=',
       recovery_codes_json = json_build_array(encode(sha256('abcde12345'::bytea), 'hex'), encode(sha256('fghij67890'::bytea), 'hex'))::text
 WHERE email = 'milo@atelier.example';

-- Three sign-ins that wait for a second factor, as SignIn leaves one where the installation
-- requires it, each under a number the suite knows and gives a browser as its cookie: milo's,
-- good for ten minutes from the moment the seed is installed; another of his, which ran out;
-- and that of ines, who has no second factor yet and was proposed a secret, sealed the same way.
INSERT INTO sign_ins_in_progress (id, user_id, secret_enc, expires_at)
VALUES ('the-sign-in-of-milo', 1003, NULL, now() + interval '10 minutes'),
       ('the-sign-in-that-ran-out', 1003, NULL, now() - interval '1 minute'),
       ('the-sign-in-of-ines', 1002, 'pg5YIwNaw4GuQZgCC4FWLG0r4qhxsJnKBbHxKhGWlBfcob4O2Va4fuPxTYrOW0D1HHJr/HRgINXmC4UbdeM=', now() + interval '10 minutes');
