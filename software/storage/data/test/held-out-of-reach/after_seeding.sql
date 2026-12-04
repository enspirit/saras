-- As test/held-by-the-younger, and the credentials Bureau Sud holds cannot be tried: they name
-- the same server and the same user, at a port where nothing listens (1144), so that nobody
-- learns whether the password they hold would still be taken. Sealed with the APP_SECRET of
-- software/saras/env/test.env: they open nothing else.
UPDATE accounts
   SET config_enc = 'u7GQQZmOlt/MMiNDd82178l4WFfkwLi4J5BkI3xnnEVL5/sii/dgIsZsueMcRMAWTqykRP19twabSRXKNDVJeB7yc4zGqJZpCNTT89x8E5yFfLWHz/gz7K2SrCQQlg3UT1AYunpCn+m+SENW4p5G45gx9Q3x+pIJ2L9l0VGsX/aDvPv+u5WV8hQRywpCiU4S/tJx47eqQ+uS3SWI/K3xXh5lrRp4+JSAKRft7Vw/VgkiVrnozD0oRfa88E86LLJrTn6l96IzdbsYxXPsgO3GbEvWcA=='
 WHERE id = 1001;
