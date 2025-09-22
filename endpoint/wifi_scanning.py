import subprocess
import time
from datetime import datetime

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
                    packet_time = parts[0]
                    
                    RSSI = parts[parts.index("signal") - 1]
                    
                    MAC_index = [i for i,p in enumerate(parts) if p.startswith("BSSID:")]
                    MAC = parts[MAC_index[0]][6:] if MAC_index else ""
                    
                    outfile.write(f"{packet_time}, {RSSI}, {MAC}\n")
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
        else:
            print("The dongle was already in monitor mode")
        run_tcpdump()
    else:
        print("The Wi-Fi dongle is not inserted")
        exit(1)