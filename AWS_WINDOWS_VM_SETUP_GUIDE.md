# AWS Windows VM Setup Guide for Safari Monitor Extension

## Overview
This guide will help you set up a Windows VM on AWS EC2 to run the Safari Monitor extension 24/7.

## Cost Estimate
- **t3.micro (1 vCPU, 1GB RAM)**: ~$7-10/month
- **t3.small (2 vCPU, 2GB RAM)**: ~$15-20/month (Recommended)
- Windows Server license is included in the price

## Prerequisites
- AWS Account (create at https://aws.amazon.com)
- Credit card for AWS billing
- Remote Desktop Client (built into Windows, available for Mac/Linux)

---

## Step 1: Launch Windows EC2 Instance

### 1.1 Sign in to AWS Console
1. Go to https://console.aws.amazon.com
2. Sign in to your AWS account
3. Select your preferred region (e.g., us-east-1)

### 1.2 Launch Instance
1. Go to **EC2 Dashboard**
2. Click **"Launch Instance"**
3. Configure as follows:

**Name and Tags:**
- Name: `Safari-Monitor-VM`

**Application and OS Images (AMI):**
- Click **"Windows"**
- Select **"Microsoft Windows Server 2022 Base"**
- Architecture: **64-bit (x86)**

**Instance Type:**
- Select **t3.small** (2 vCPU, 2GB RAM)
- For testing, you can start with t3.micro, but t3.small is recommended for browser automation

**Key Pair (login):**
- Click **"Create new key pair"**
- Key pair name: `safari-monitor-key`
- Key pair type: **RSA**
- Private key file format: **.pem** (or .ppk if using PuTTY)
- Click **"Create key pair"** and save the file securely

**Network Settings:**
- Click **"Edit"**
- Auto-assign public IP: **Enable**
- Firewall (security groups): **Create security group**
  - Security group name: `safari-monitor-sg`
  - Description: `Security group for Safari Monitor VM`
  - Add rules:
    - **RDP** (3389) - Source: **My IP** (for security)
    - **HTTPS** (443) - Source: **0.0.0.0/0** (for web browsing)

**Configure Storage:**
- Size: **30 GB** (default)
- Volume Type: **gp3** (General Purpose SSD)

**Advanced Details:**
- Leave as default

### 1.3 Launch
1. Click **"Launch Instance"**
2. Wait 2-3 minutes for the instance to start
3. Note your **Instance ID** and **Public IP address**

---

## Step 2: Connect to Your Windows VM

### 2.1 Get Windows Password
1. In EC2 Dashboard, select your instance
2. Click **"Connect"** → **"RDP client"** tab
3. Click **"Get Password"**
4. Click **"Choose File"** and select your `.pem` key file
5. Click **"Decrypt Password"**
6. Copy the password (save it somewhere safe)

### 2.2 Connect via Remote Desktop

**On Windows:**
1. Open **Remote Desktop Connection** (mstsc.exe)
2. Enter your **Public IP address**
3. Username: `Administrator`
4. Password: (the decrypted password from above)
5. Click **"Connect"**

**On Mac:**
1. Download **Microsoft Remote Desktop** from App Store
2. Add PC with your **Public IP**
3. Username: `Administrator`
4. Password: (decrypted password)
5. Connect

**On Linux:**
1. Install Remmina: `sudo apt install remmina`
2. Open Remmina
3. Protocol: **RDP**
4. Server: Your **Public IP**
5. Username: `Administrator`
6. Password: (decrypted password)
7. Connect

---

## Step 3: Install Firefox on Windows VM

Once connected to your Windows VM:

1. **Open PowerShell as Administrator**
2. Run these commands:

```powershell
# Download Firefox installer
Invoke-WebRequest -Uri "https://download.mozilla.org/?product=firefox-latest&os=win64&lang=en-US" -OutFile "$env:TEMP\firefox-installer.exe"

# Install Firefox silently
Start-Process -FilePath "$env:TEMP\firefox-installer.exe" -ArgumentList "/S" -Wait

# Clean up
Remove-Item "$env:TEMP\firefox-installer.exe"
```

3. Firefox will be installed in `C:\Program Files\Mozilla Firefox\`

---

## Step 4: Install Safari Monitor Extension

### 4.1 Transfer Extension Files
**Option A: Using Remote Desktop (Easiest)**
1. On your local computer, copy the extension folder
2. In Remote Desktop, paste to `C:\SafariMonitor\`

**Option B: Using AWS S3**
1. Upload extension to S3 bucket
2. Download from VM using AWS CLI

**Option C: Using GitHub**
1. Push extension to private GitHub repo
2. Clone on VM

### 4.2 Install Extension in Firefox
1. Open Firefox on the VM
2. Type `about:debugging` in address bar
3. Click **"This Firefox"**
4. Click **"Load Temporary Add-on"**
5. Navigate to `C:\SafariMonitor\` and select `manifest.json`

**Important:** Temporary add-ons are removed when Firefox closes. To make it permanent:
- Package as XPI and sign it, OR
- Use Firefox Developer Edition with permanent temporary add-ons

---

## Step 5: Configure Extension

1. Click the extension icon in Firefox
2. Go to **Settings**
3. Configure:
   - **Telegram Bot Token** and **Chat ID**
   - **Email Gateway URL** and **Secret Key**
   - **Enable all notifications**
4. Click **"Save Settings"**
5. Test notifications

---

## Step 6: Auto-Start Configuration

### 6.1 Keep Firefox Running on Startup

Create a PowerShell script: `C:\SafariMonitor\start-monitor.ps1`

```powershell
# Start Firefox with Safari Bookings page
Start-Process "C:\Program Files\Mozilla Firefox\firefox.exe" -ArgumentList "https://operators.safaribookings.com/requests"

# Keep script running
while ($true) {
    Start-Sleep -Seconds 3600
}
```

### 6.2 Create Startup Task

Run in PowerShell as Administrator:

```powershell
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-ExecutionPolicy Bypass -File C:\SafariMonitor\start-monitor.ps1"
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "Administrator" -LogonType Interactive -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask -TaskName "SafariMonitor" -Action $action -Trigger $trigger -Principal $principal -Settings $settings
```

---

## Step 7: Keep Session Active

Windows VMs lock the screen when RDP disconnects, which can stop browser automation.

### Solution: Disable Lock Screen

Run in PowerShell as Administrator:

```powershell
# Disable lock screen timeout
powercfg /change monitor-timeout-ac 0
powercfg /change standby-timeout-ac 0

# Disable screen saver
Set-ItemProperty -Path "HKCU:\Control Panel\Desktop" -Name ScreenSaveActive -Value 0

# Keep RDP session active
Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" -Name KeepAliveEnable -Value 1 -Force
Set-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" -Name KeepAliveInterval -Value 1 -Force
```

---

## Step 8: Monitoring and Maintenance

### Check if Extension is Running
1. RDP into the VM
2. Open Firefox
3. Check if extension icon is visible
4. Check `about:debugging` to ensure extension is loaded

### View Logs
1. Open Firefox
2. Go to `about:debugging` → **"This Firefox"**
3. Find Safari Monitor → Click **"Inspect"**
4. Check console for logs

### Restart if Needed
If the extension stops working:
1. Close Firefox completely
2. Restart the scheduled task OR reboot the VM

---

## Cost Optimization Tips

1. **Use Spot Instances**: Save up to 90% (but can be terminated)
2. **Stop when not needed**: Stop the instance when not monitoring (you only pay for storage)
3. **Use smaller instance**: Start with t3.micro ($7/month) and upgrade if needed
4. **Set up billing alerts**: AWS Console → Billing → Budget Alerts

---

## Troubleshooting

### Can't Connect via RDP
- Check security group allows RDP from your IP
- Verify instance is running (green status)
- Wait 5 minutes after launch for Windows to fully boot

### Firefox Won't Start on Boot
- Check scheduled task in Task Scheduler
- Ensure task runs with highest privileges
- Check PowerShell execution policy

### Extension Not Loading
- Firefox temporary add-ons don't persist after restart
- Use Firefox Developer Edition for persistent temporary add-ons
- Or sign the extension and install as permanent

### High CPU/Memory Usage
- Upgrade to t3.small or t3.medium
- Close unused applications
- Monitor with Task Manager

---

## Security Best Practices

1. **Change Administrator Password**: Use strong password
2. **Enable Windows Firewall**: Default is enabled
3. **Keep Windows Updated**: Enable automatic updates
4. **Restrict RDP Access**: Only allow your IP in security group
5. **Use IAM Roles**: Don't store AWS credentials on VM
6. **Regular Backups**: Create AMI snapshots weekly

---

## Alternative: Use AWS Lightsail

For simpler setup and predictable pricing:

1. Go to https://lightsail.aws.amazon.com
2. Create instance
3. Select **Windows Server 2022**
4. Choose **$20/month plan** (2 vCPU, 4GB RAM)
5. Much simpler than EC2, same result!

---

## Next Steps

Once your VM is running:
1. ✅ Install Firefox
2. ✅ Load Safari Monitor extension
3. ✅ Configure settings (Telegram, Email)
4. ✅ Test notifications
5. ✅ Set up auto-start
6. ✅ Monitor for 24 hours to ensure stability

**Questions? Let me know and I'll help you troubleshoot!**
