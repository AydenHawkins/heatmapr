Client:


Server:


Endpoint:

To run the inital scanning script -
  1. Open a Linux CLI
  2. Ensure tcpdump is installed and up-to-date
  3. Run the script with the command "sudo python3 wifi_scanning.py"
     
The script first checks if the appropriate Wi-Fi dongle is connected to the device trying to run the script, then sets the dongle to monitor mode if it not already in monitor mode.
Then it runs tcpdump, cleans some data, and writes it to a file in the samples/ directory. The name of the file corresponds to the date and time that the script was run.
For testing purposes, the script creates a new file each time as of now. The data in the file is in the following format: Timestamp, RSSI, MAC Address

