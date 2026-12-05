-- Milo last acted in Bureau Sud, on a browser he has since signed out of: where he signs in
-- next, it is there. The session the suite knows of him still acts in Atelier Nord.
UPDATE memberships
   SET acted_at = now()
 WHERE user_id = 1003 AND org_id = 1002;
