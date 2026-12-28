DELETE FROM "user"
WHERE substr(name,1,6)='Prueba'
  AND length(name)=12
  AND ltrim(substr(name,7),'0123456789abcdef')=''
  AND id NOT IN (
    SELECT user_id FROM player
    WHERE caudillo IS NOT NULL
      AND (caudillo->>'first' <> 'Prueba' OR caudillo->>'last' <> 'Prueba')
  );
