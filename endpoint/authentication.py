"""This module gets the api key from a file and tries to authenticate."""

import json
import requests

def send_data(filename):
    with open("/home/pi/.config/auth.json", encoding="utf-8") as config_file:
        config = json.load(config_file)

    API_KEY = config.get("api_key")
    MOCK_URL = "https://bc8b818f-41f2-4a89-a91b-26b1da019459.mock.pstmn.io/upload_success"

    headers = {"Content-Type": "application/json", "x-api-key": API_KEY}
    
    with open(filename, encoding="utf-8") as data_file:
        payload = json.load(data_file)
    
    try:
        response = requests.post(MOCK_URL, headers=headers, json=payload, timeout=20)
        response.raise_for_status()
    except requests.exceptions.HTTPError as errh:
        print("HTTP Error:", errh)
    except requests.exceptions.ConnectionError as errc:
        print("Connection Error:", errc)
    except requests.exceptions.Timeout as errt:
        print("Timeout Error:", errt)
    except requests.exceptions.RequestException as err:
        print("Unexpected Exception:", err)
    print(response.json())

