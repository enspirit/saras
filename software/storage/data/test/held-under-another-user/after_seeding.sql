-- As test/held-by-the-younger, and Bureau Sud reaches its mailbox as another user of the same
-- server (`somebody-else`), whom the mailbox of the stack does not know: what it holds is not
-- the mailbox that `testuser` opens, whatever the address it was connected under. Sealed with
-- the APP_SECRET of software/saras/env/test.env: it opens nothing.
UPDATE accounts
   SET config_enc = 'ZLpZvwDwqA7M5PP4IcK3/gGm+xy2nDfO1Cba6rQC82sEm33DwIC9HJuXZzyIjUiVvI0Z33WBPYkrCit0kA9kpTvpM+CUbHjZX28687oU5/iu4GBOSwDWllblUyqxC4dTunDb+ao0Orc+U5NsC2ILfpRfOcNqHiBvbsm3uqobKgBJ0J7tG7N6aCp0OhphbZhsj8rG6GHBxMxrLOCAeCR27zlFxApQY9l+ITzvdj/VxnGLknw6BxMHz2HG88N30X6wEOSy2El+te4nZqKyxmpGM9d3UFOZ45JQjoNEv7M='
 WHERE id = 1001;
