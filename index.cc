#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecure.h>
#include <SoftwareSerial.h>
#include <Adafruit_Fingerprint.h>

// --- CONFIGURATION ---
const char* ssid = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";

// Replace with your Google Web App URL (from the Deploy step)
// It usually looks like: https://script.google.com/macros/s/XXXXX/exec
const char* scriptURL = "https://script.google.com/macros/s/YOUR_SCRIPT_ID_HERE/exec"; 

// --- PINS & SENSOR SETUP ---
// SoftwareSerial(RX, TX) -> Connect Sensor TX to D2, Sensor RX to D3
SoftwareSerial mySerial(4, 0); 
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);

void setup() {
  Serial.begin(115200);
  
  // 1. Initialize Fingerprint Sensor
  finger.begin(57600);
  if (finger.verifyPassword()) {
    Serial.println("Found fingerprint sensor!");
  } else {
    Serial.println("Did not find fingerprint sensor :(");
    while (1) { delay(1); }
  }

  // 2. Connect to Wi-Fi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected!");
}

void loop() {
  // 1. Check for a finger
  int fingerprintID = getFingerprintID();

  // 2. If a valid finger is found (ID > 0), send to Google
  if (fingerprintID > 0) {
    Serial.print("Sending Attendance for ID: ");
    Serial.println(fingerprintID);
    sendAttendance(fingerprintID);
    
    // Add a delay to prevent multiple logs for the same press
    delay(2000); 
  }
  delay(50);
}

// --- HELPER FUNCTION: Read the Sensor ---
int getFingerprintID() {
  uint8_t p = finger.getImage();
  if (p != FINGERPRINT_OK) return -1;

  p = finger.image2Tz();
  if (p != FINGERPRINT_OK) return -1;

  p = finger.fingerFastSearch();
  if (p != FINGERPRINT_OK) return -1;

  // Found a match!
  return finger.fingerID;
}

// --- HELPER FUNCTION: Send to Google Sheets ---
void sendAttendance(int id) {
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure client;
    client.setInsecure(); // Bypass SSL certificate check (Crucial for ESP8266/Google)

    HTTPClient https;
    
    // We must handle Google's 302 Redirects
    https.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
    
    if (https.begin(client, scriptURL)) { 
      https.addHeader("Content-Type", "application/json");
      
      // Create JSON payload: {"id": 1}
      String payload = "{\"id\": " + String(id) + "}";
      
      int httpCode = https.POST(payload);
      
      if (httpCode > 0) {
        Serial.printf("[HTTPS] POST... code: %d\n", httpCode);
        if (httpCode == HTTP_CODE_OK) {
           Serial.println("Success! Attendance Logged.");
        }
      } else {
        Serial.printf("[HTTPS] POST... failed, error: %s\n", https.errorToString(httpCode).c_str());
      }
      https.end();
    } else {
      Serial.println("[HTTPS] Unable to connect");
    }
  }
}