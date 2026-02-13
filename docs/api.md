### getSkills
curl --location --request POST 'http://127.0.0.1:5612/business/invoke' \
--header 'User-Agent: Apifox/1.0.0 (https://apifox.com)' \
--header 'Accept: */*' \
--header 'Host: 127.0.0.1:5612' \
--header 'Connection: keep-alive' \
--header 'Content-Type: application/json' \
--data-raw '{
    "group": "skillsmp",
    "action": "getSkills",
    "params": {"page":1, "limit":12, "sortBy": "stars", "search": ""}
}'