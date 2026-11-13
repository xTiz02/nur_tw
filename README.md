# Carpeta raiz de nurtw (Implementacion de Nila con twitch)

Backend propio para que Nila pueda escuchar e interactuar con los streams en twitch.

# Suscripcion a eventos de twitch Sub
##  Simular evento con Twitch CLI (Cheer / Bits):
$ twitch event trigger cheer -F http://localhost:8085/eventsub -s mi_secreto_super_seguro_123456789
✔ Request Sent. Received Status Code: 204
✔ Server Said: 
{"subscription":{"id":"2e7dde00-f877-37d9-8035-cfc92e64f807","status":"enabled","type":"channel.cheer","version":"1","condition":{"broadcaster_user_id":"25830860"},"transport":{"method":"webhook","callback":"null"},"created_at":"2026-11-08T17:24:23.7902976Z","cost":0},"event":{"user_id":"56606494","user_login":"testFromUser","user_name":"testFromUser","broadcaster_user_id":"25830860","broadcaster_user_login":"testBroadcaster","broadcaster_user_name":"testBroadcaster","is_anonymous":false,"message":"This is a test event.","bits":100}}

## Simular evento con Twitch CLI (Sub Message con texto):
$ twitch event trigger channel.subscription.message -F http://localhost:8085/eventsub -s mi_secreto_super_seguro_123456789
✔ Request Sent. Received Status Code: 204
✔ Server Said: 
{"subscription":{"id":"0e89c745-d3bd-c465-6828-9682be0dc76e","status":"enabled","type":"channel.subscription.message","version":"1","condition":{"broadcaster_user_id":"89594985"},"transport":{"method":"webhook","callback":"null"},"created_at":"2026-11-08T17:30:03.1616716Z","cost":0},"event":{"user_id":"85378070","user_login":"testFromUser","user_name":"testFromUser","broadcaster_user_id":"89594985","broadcaster_user_login":"testBroadcaster","broadcaster_user_name":"testBroadcaster","tier":"1000","message":{"text":"Hello from the Twitch CLI! twitchdevLeek","emotes":[{"begin":26,"end":39,"id":"304456816"}]},"cumulative_months":70,"streak_months":66,"duration_months":1}}
