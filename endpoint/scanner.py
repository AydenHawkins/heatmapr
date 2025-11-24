"""This module implements the Scanner class"""

import subprocess
from datetime import datetime
from endpoint.data_sender import DataSender
from endpoint.logger import Logger
from endpoint.scanner_exception import ScannerException


class Scanner:
    """Scanner class for capturing WiFi packets and logging readings

    Attributes:
        api_key (str): Unique api key used to authenticate
        name (str): The Pi's name i.e. seng-mu
        log_file (str): The filename to log to
        endpoint (str): The url to send data to
        sender (DataSender): DataSender used to access the endpoint
        logger (Logger): Logger class used to write to the log file

    Methods:
        start_listening(interface:str): Begins listening for packets
    """

    def __init__(self, api_key, name, log_file, endpoint):
        self.api_key = api_key
        self.name = name
        self.log_file = log_file
        self.endpoint = endpoint

        self.sender = DataSender(api_key, name, endpoint)
        self.logger = Logger(log_file)

        self.start_listening()

    def has_correct_dongle(self):
        """Checks if the device the script is being run on has the correct Wi-Fi dongle

        Returns:
            bool: Whether the device has the correct Wi-Fi dongle
        """
        result = subprocess.run(["lsusb"], capture_output=True, text=True, check=False)
        return "TP-Link 802.11ac NIC" in result.stdout

    def set_to_monitor(self, interface="wlan1"):
        """Sets the interface into monitor mode

        Args:
            interface (str, optional): The interface to set into monitor mode

        Returns:
            None
        """
        subprocess.run(["sudo", "ip", "link", "set", interface, "down"], check=False)
        subprocess.run(
            ["sudo", "iw", interface, "set", "monitor", "control"], check=False
        )
        subprocess.run(["sudo", "ip", "link", "set", interface, "up"], check=False)

    def set_channel(self, channel, interface="wlan1"):
        """Sets the interface to a hardcoded channel

        Args:
            channel (int): the channel to listen on with the dongle
            interface (str, optional): the interface on which to switch channels

        Returns:
            None

        """
        subprocess.run(
            ["sudo", "iw", "dev", interface, "set", "channel", channel], check=False
        )

    def find_channel(self):
        """Finds the channel that the pi is connected to

        Args:
            None

        Returns:
            The channel the pi is connected to (int)

        """
        result = subprocess.run(
            ["sudo", "iw", "dev", "wlan0", "info"],
            capture_output=True,
            text=True,
            check=False,
        )
        text = result.stdout
        text = text.split()
        channel_index = text.index("channel")
        return text[channel_index + 1]

    def is_in_monitor_mode(self, interface="wlan1"):
        """Checks if the interface is in monitor mode

        Args:
            interface (str, optional): The interface to check

        Returns:
            bool: If the interface is in monitor mode
        """
        result = subprocess.run(
            ["iw", "dev", interface, "info"],
            capture_output=True,
            text=True,
            check=False,
        )
        return "type monitor" in result.stdout

    def configure(self):
        """Sets up the configuration of the pi

        Args:
            None

        Returns:
            None
        """
        if self.has_correct_dongle():
            if not self.is_in_monitor_mode():
                self.set_to_monitor()
            self.set_channel(self.find_channel())
        else:
            raise ScannerException("Does not have the correct dongle")

    def start_listening(self, interface="wlan1"):
        """Runs the tcpdump command and collects the data to a log file

        Args:
            interface (str, optional): The interface that will be used to listen for data
            output_file (str, optional): The path to the JSON log file

        Returns:
            None
        """
        try:
            self.configure()

        except ScannerException as e:
            print(f"ScannerError: {e}")
            return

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
        ]

        mac_location = 3
        packet_location = 0
        with subprocess.Popen(
            command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True
        ) as process:
            try:
                for line in process.stdout:
                    parts = line.split()
                    print(parts)
                    try:
                        packet_time = parts[packet_location]

                        rssi = (
                            parts[parts.index("signal") - 1]
                            if "signal" in parts
                            else ""
                        )

                        rssi_end = rssi.index("d")
                        rssi = rssi[:rssi_end]

                        mac_index = [
                            i for i, p in enumerate(parts) if p.startswith("SA:")
                        ]
                        mac = parts[mac_index[0]][mac_location:] if mac_index else None
                        
                        if mac is None:
                            raise ValueError
                        
                        new_reading = {
                            "mac": f"{mac}",
                            "rssi": f"{rssi}",
                            "localTime": f"{packet_time}",
                        }

                        new_payload = {
                            "timestamp": datetime.now().strftime("%Y-%m-%d"),
                            "readings": [new_reading],
                        }
                        self.sender.send(new_payload)
                        self.logger.log(new_reading)
                        print(self.logger.buffer)

                    except (IndexError, ValueError) as e:
                        print(e)
            except KeyboardInterrupt:
                process.terminate()
