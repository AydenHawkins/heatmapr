"""This module grabs the api key from a config file outside the repo and 
	attempts to authenticate with the server.
"""

import json
import requests

with open("/home/pi/.config/auth.json", encoding="utf-8") as config_file:
    config = json.load(config_file)

API_KEY = config.get("api_key")
MOCK_URL = "https://bc8b818f-41f2-4a89-a91b-26b1da019459.mock.pstmn.io/success"

headers = {"api_key": API_KEY}

try:
    response = requests.post(MOCK_URL, headers=headers, timeout=20)
    response.raise_for_status()
    print(response.json())
except requests.exceptions.HTTPError as errh:
    print("HTTP Error:", errh)
except requests.exceptions.ConnectionError as errc:
    print("Connection Error:", errc)
except requests.exceptions.Timeout as errt:
    print("Timeout Error:", errt)
except requests.exceptions.RequestException as err:
    print("Unexpected Exception:", err)
