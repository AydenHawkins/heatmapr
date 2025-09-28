import subprocess
import time
from datetime import datetime

PACKET_TIME = 0
MAC_START = 6

def has_correct_dongle():
    result = subprocess.run(["lsusb"], capture_output=True, text=True)
    return "TP-Link 802.11ac NIC" in result.stdout

def set_to_monitor(interface="wlan1"):
    subprocess.run(["sudo", "ip", "link", "set", interface, "down"])
    subprocess.run(["sudo", "iw", interface, "set", "monitor", "control"])
    subprocess.run(["sudo", "ip", "link", "set", interface, "up"])
    
def is_in_monitor_mode(interface="wlan1"):
    result = subprocess.run(["iw", "dev", interface, "info"], capture_output=True, text=True)
    return "type monitor" in result.stdout
    
def run_tcpdump(interface="wlan1", output_file=None):
    if output_file is None:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"samples/{interface}_{timestamp}_.txt"
    else:
        filename = output_file
    with open(filename, "w") as outfile:
        outfile.write("time, RSSI, MAC\n")
        
        command = ["sudo", "tcpdump", "-i", interface, "-n", "-v", "-e"]
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
        
        try:
            for line in process.stdout:
                parts = line.split()
                try:
                    packet_time = parts[PACKET_TIME]
                    
                    rssi = parts[parts.index("signal") - 1]
                    RSSI_END = rssi.index("d")
                    rssi = rssi[:RSSI_END]
                    
                    mac_index = [i for i,p in enumerate(parts) if p.startswith("BSSID:")]
                    mac = parts[mac_index[0]][MAC_START:] if mac_index else ""
                    
                    outfile.write(f"{packet_time}, {rssi}, {mac}\n")
                except Exception as e:
                    continue
        except KeyboardInterrupt:
            process.terminate()
        
        

if __name__ == "__main__":
    if has_correct_dongle():
        print("The appropriate dongle was found")
        if not is_in_monitor_mode():
            print("Setting the dongle to monitor mode")
            set_to_monitor()
            print("Now in monitor mode")
        else:
            print("The dongle was already in monitor mode")
        print("Running tcpdump. Use Control+C to exit.")
        run_tcpdump()
    else:
        print("The Wi-Fi dongle is not inserted")
        exit(1)
