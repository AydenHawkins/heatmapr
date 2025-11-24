"""This module creates a Scanner which collects data"""

import json
from datetime import datetime
from endpoint.scanner import Scanner


def get_credentials():
    """Finds credentials from the config file

    Args:
        None

    Returns:
        api_key (str): The api key
        name (str): The Pi's name i.e. seng-mu
    """
    with open("/home/pi/.config/auth.json", encoding="utf-8") as config_file:
        config = json.load(config_file)

    api_key = config.get("api_key")
    name = config.get("name")

    return api_key, name


if __name__ == "__main__":
    key, nm = get_credentials()
    LOG_FILE = f'{datetime.now().strftime("%Y-%m-%d")}.json'
    ENDPOINT = (
        "https://bc8b818f-41f2-4a89-a91b-26b1da019459.mock.pstmn.io/upload_success"
    )
    scanner = Scanner(key, nm, LOG_FILE, ENDPOINT)
