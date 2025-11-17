"""Wi-Fi signal capture and processing module.

This module uses tcpdump to read live Wi-Fi frames, extracts MAC addresses,
RSSI values, and timestamps, and writes the results to a JSON file for later
processing.
"""

import subprocess
from datetime import datetime
import json
import sys
import os
import signal
from authentication import send_data

PACKET_TIME = 0
MAC_START = 3
BASE_DIR = "/home/pi/seng401-project-jahc/endpoint/samples"

TIMESTAMP = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
FILE_ENDING = f"wlan1_{TIMESTAMP}_.json"
TEMP_FILENAME = os.path.join(BASE_DIR, FILE_ENDING)


def has_correct_dongle():
    """Checks if the device the script is being run on has the correct Wi-Fi dongle

    Returns:
        bool: Whether the device has the correct Wi-Fi dongle
    """
    result = subprocess.run(["lsusb"], capture_output=True, text=True, check=False)
    return "TP-Link 802.11ac NIC" in result.stdout


def set_to_monitor(interface="wlan1"):
    """Sets the interface into monitor mode

    Args:
        interface (str, optional): The interface to set into monitor mode

    Returns:
        None
    """
    subprocess.run(["sudo", "ip", "link", "set", interface, "down"], check=False)
    subprocess.run(["sudo", "iw", interface, "set", "monitor", "control"], check=False)
    subprocess.run(["sudo", "ip", "link", "set", interface, "up"], check=False)

def set_channel(channel, interface="wlan1"):
    """Sets the interface to a hardcoded channel
    
    Args:
        channel (int): the channel to listen on with the dongle 
        interface (str, optional): the interface on which to switch channels
        
    Returns:
        None
    
    """
    subprocess.run(["sudo", "iw", "dev", interface, "set", "channel", channel], check=False)
    
def find_channel():
    """Finds the channel that the pi is connected to
    
    Args:
        None
        
    Returns:
        The channel the pi is connected to (int)
    
    """
    result = subprocess.run(["sudo", "iw", "dev", "wlan0", "info"], capture_output=True, text=True, check=False)
    text = result.stdout
    text = text.split()
    channel_index = text.index("channel")
    return text[channel_index + 1]
    

def is_in_monitor_mode(interface="wlan1"):
    """Checks if the interface is in monitor mode

    Args:
        interface (str, optional): The interface to check

    Returns:
        bool: If the interface is in monitor mode
    """
    result = subprocess.run(
        ["iw", "dev", interface, "info"], capture_output=True, text=True, check=False
    )
    return "type monitor" in result.stdout


def run_tcpdump(interface="wlan1", output_file=None):
    """Runs the tcpdump command and collects the data to a log file

    Args:
        interface (str, optional): The interface that will be used to listen for data
        output_file (str, optional): The path to the JSON log file

    Returns:
        None
    """
    if output_file is None:
        timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        filename = f"{interface}_{timestamp}_.json"
        filename = os.path.join(BASE_DIR, filename)
    else:
        filename = output_file

    start_json_file(filename)

    command = [
        "sudo",
        "tcpdump",
        "-i",
        interface,
        "-s",
        "0",
        "-n",
        "-v",
        "-e",
        "ether",
        "host",
        "16:94:6c:5c:60:64",
    ]

    with subprocess.Popen(
        command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True
    ) as process:
        try:
            first_line = True
            for line in process.stdout:
                parts = line.split()
                try:
                    packet_time = parts[PACKET_TIME]

                    rssi = parts[parts.index("signal") - 1] if "signal" in parts else ""
                    rssi_end = rssi.index("d")
                    rssi = rssi[:rssi_end]

                    mac_index = [i for i, p in enumerate(parts) if p.startswith("SA:")]
                    mac = parts[mac_index[0]][MAC_START:] if mac_index else ""

                    new_reading = {
                        "mac": f"{mac}",
                        "rssi": f"{rssi}",
                        "localTime": f"{packet_time}",
                    }
                    append_reading(filename, new_reading, first_line)
                    first_line = False
                except (IndexError, ValueError):
                    continue
        except KeyboardInterrupt:
            process.terminate()
            end_json_file(filename)


def start_json_file(filename):
    """Begin  the JSON file setting it up to be ready to receive readings

    Args:
        filename (str): Path to the JSON file

    Returns:
        None
    """
    with open(filename, "w", encoding="utf-8") as outfile:
        header = {"timestamp": datetime.now().strftime("%Y-%m-%d"), "readings": []}
        outfile.write("{\n")
        outfile.write(f'    "timestamp": "{header["timestamp"]}", \n')
        outfile.write('    "readings": [\n')


def append_reading(filename, reading, first=False):
    """Append a single reading to the JSON file.

    Args:
        filename (str): Path to the JSON file
        reading (dict): Wi-Fi reading data containing MAC, RSSI, and local time
        first (bool, optional): Whether this is the first reading being added

    Returns:
        None
    """
    with open(filename, "a", encoding="utf-8") as outfile:
        if not first:
            outfile.write(",\n")
        json.dump(reading, outfile, indent=6)


def end_json_file(filename):
    """Append to the JSON file (ending it) to keep the correct structure.

    Args:
        filename (str): Path to the JSON file

    Returns:
        None
    """
    with open(filename, "a", encoding="utf-8") as outfile:
        outfile.write("\n   ]\n}")


def handle_exit(_signum, _frame):
    """Handler for when the script is killed, we still end the JSON.

    Args:
        signum (int): type of interrupt
        frame (types.FrameType): current stack frame from signal

    Returns:
        None
    """
    end_json_file(TEMP_FILENAME)
    send_data(TEMP_FILENAME)
    sys.exit(0)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, handle_exit)
    signal.signal(signal.SIGINT, handle_exit)
    

    if has_correct_dongle():
        print("The appropriate dongle was found")
        if not is_in_monitor_mode():
            print("Setting the dongle to monitor mode")
            set_to_monitor()
            print("Now in monitor mode")
        else:
            print("The dongle was already in monitor mode")
        channel = find_channel()
        set_channel(channel)
        print("Running tcpdump. Use Control+C to exit.")
        run_tcpdump(output_file=TEMP_FILENAME)
    else:
        print("The Wi-Fi dongle is not inserted")
        sys.exit(1)
