Client:
wireframes: https://www.figma.com/design/JClCchChAjZ977ck5EU4bd/seng401-project-jahc?node-id=6-242
https://react.dev/
https://react.dev/learn
https://www.w3schools.com/react/

Server:
This project uses PostgreSQL (https://www.postgresql.org/) as the database management system. 
This project uses ExpressJS (https://expressjs.com/) as the backend applicaiton framework.
  - You can get started using Express by following the instructions on their website here: https://expressjs.com/en/starter/installing.html
  - To learn more about ExpressJS, checkout the following YouTube video by freecodecamp: https://youtu.be/Oe421EPjeBE?si=k4oFyq49zpyCtIYq

To run the ExpressJS server:

  1. Navigate to the server directory
  2. In terminal enter: npm start
  3. In brower follow the URL: localhost:4000/hello
  4. terminate project with ctrl + c

Server linter: ESLint
Docker Image: https://hub.docker.com/_/postgres/

First-time setup with Docker:

1. Install Docker Desktop: https://www.docker.com/products/docker-desktop/
2. Create environment files in root and server/prisma 
3. In root, start only the database: docker compose up -d db
4. Verify DB is running with: docker compose ps
5. Apply schema and seed the database: cd server -> npx prisma migrate reset -> y to reset -> cd ..
6. Build all containers (only needed first time / when dependencies change): docker compose build
7. Start all services: docker compose up -d
8. Verify containers are running: docker compose ps
9. Open frontend at: http://localhost:3000
10. Open prisma studio to view DB: cd server -> npx prisma studio
11. Stop containers with: docker compose down

Normal Docker run (after first-time setup):

1. Start containers: docker compose up -d
2. Terminate containers: docker compose down

When you want to reset and reseed the DB:

1. In root, start only the database: docker compose up -d db
2. Navigate to server: cd server
3. Reset prisma schema and data: npx prisma migrate reset   # y, y
4. Navigate back to root: cd ..
5. Start server and client: docker compose up -d





Endpoint:

 - Linting/Code Formatting - 
All endpoint scripts use black for autoformatting the python code, and pylint for static analysis.

To run the inital scanning script -
  1. Open a Linux CLI
  2. Ensure tcpdump is installed and up-to-date
  3. Run the script with the command "sudo python3 wifi_scanning.py"
     
The script first checks if the appropriate Wi-Fi dongle is connected to the device trying to run the script, then sets the dongle to monitor mode if it not already in monitor mode.
Then it runs tcpdump, cleans some data, and writes it to a file in the samples/ directory. The name of the file corresponds to the date and time that the script was run.
For testing purposes, the script creates a new file each time as of now. The data in the file is in the following format: Timestamp, RSSI, MAC Address


Raw tcmpdump Output Example (More Details in the Design Document):

19:29:55.816606 958062941us tsft 6.0 Mb/s 2412 MHz 11g -72dBm signal -72dBm signal antenna 0 -75dBm signal antenna 1 0us BSSID:c8:08:73:8f:2a:98 DA:ff:ff:ff:ff:ff:ff SA:c8:08:73:8f:2a:98 Beacon (Lighthouse_Resident_WiFi) [6.0* 9.0 12.0* 18.0 24.0* 36.0 48.0 54.0 Mbit] ESS CH: 1, PRIVACY
