# Database Connection Troubleshooting Guide

This guide will help you resolve database connection issues with the SignBridge backend.

## Quick Diagnosis

Run the diagnostic script to identify the exact issue:

```bash
cd backend
npm run diagnose-db
```

This will test each component of the database connection and provide specific solutions.

## Common Issues and Solutions

### 1. MySQL Not Running

**Symptoms:**
- Error: `ECONNREFUSED` or `ETIMEDOUT`
- "Can't connect to MySQL server"

**Solutions:**

#### Windows:
```bash
# Start MySQL service
net start mysql

# Or through Services
services.msc → Find MySQL → Start
```

#### macOS (with Homebrew):
```bash
brew services start mysql
```

#### Linux (Ubuntu/Debian):
```bash
sudo systemctl start mysql
sudo systemctl enable mysql
```

#### Linux (CentOS/RHEL):
```bash
sudo systemctl start mysqld
sudo systemctl enable mysqld
```

### 2. Wrong Credentials

**Symptoms:**
- Error: `ER_ACCESS_DENIED_ERROR`
- "Access denied for user"

**Solutions:**

1. **Check your .env file** in the backend directory:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_password
DB_NAME=signbridge
```

2. **Test MySQL credentials manually:**
```bash
mysql -u root -p
```

3. **Reset MySQL root password** (if needed):
```bash
# Stop MySQL
sudo systemctl stop mysql

# Start in safe mode
sudo mysqld_safe --skip-grant-tables &

# Connect and reset password
mysql -u root
UPDATE mysql.user SET authentication_string=PASSWORD('newpassword') WHERE User='root';
FLUSH PRIVILEGES;
exit;

# Restart MySQL normally
sudo systemctl restart mysql
```

### 3. Database Doesn't Exist

**Symptoms:**
- Error: `ER_BAD_DB_ERROR`
- "Unknown database 'signbridge'"

**Solution:**
```bash
cd backend
npm run init-db
```

### 4. Port Issues

**Symptoms:**
- Error: `ECONNREFUSED`
- Connection timeout

**Solutions:**

1. **Check if MySQL is listening on the correct port:**
```bash
# Windows
netstat -an | findstr 3306

# macOS/Linux
netstat -an | grep 3306
```

2. **Find MySQL configuration file and check port:**
```bash
# Windows (usually)
C:\ProgramData\MySQL\MySQL Server 8.0\my.ini

# macOS (Homebrew)
/usr/local/etc/my.cnf

# Linux
/etc/mysql/mysql.conf.d/mysqld.cnf
```

3. **Update .env file with correct port:**
```env
DB_PORT=3306  # or whatever port MySQL is using
```

### 5. Permission Issues

**Symptoms:**
- Error: `ER_ACCESS_DENIED_ERROR`
- User exists but can't access database

**Solutions:**

1. **Grant permissions to user:**
```sql
-- Connect as root
mysql -u root -p

-- Grant all privileges
GRANT ALL PRIVILEGES ON signbridge.* TO 'root'@'localhost';
FLUSH PRIVILEGES;

-- Or create a specific user
CREATE USER 'signbridge'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON signbridge.* TO 'signbridge'@'localhost';
FLUSH PRIVILEGES;
```

2. **Update .env with new user:**
```env
DB_USER=signbridge
DB_PASSWORD=password
```

### 6. Firewall Issues

**Symptoms:**
- Connection timeout
- Works locally but not remotely

**Solutions:**

1. **Check firewall settings:**
```bash
# Windows
netsh advfirewall firewall show rule name="MySQL"

# macOS
sudo pfctl -sr | grep 3306

# Linux
sudo ufw status | grep 3306
```

2. **Allow MySQL through firewall:**
```bash
# Windows
netsh advfirewall firewall add rule name="MySQL" dir=in action=allow protocol=TCP localport=3306

# Linux (UFW)
sudo ufw allow 3306

# Linux (iptables)
sudo iptables -A INPUT -p tcp --dport 3306 -j ACCEPT
```

## Alternative Solutions

### Option 1: Use XAMPP/WAMP/MAMP

If you're having trouble with standalone MySQL:

1. Download and install XAMPP (Windows/macOS/Linux)
2. Start Apache and MySQL services
3. Access phpMyAdmin at `http://localhost/phpmyadmin`
4. Create database `signbridge`
5. Update .env:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=signbridge
```

### Option 2: Use Docker

Create a `docker-compose.yml` file:

```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    container_name: signbridge-mysql
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: signbridge
      MYSQL_USER: signbridge
      MYSQL_PASSWORD: password
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

Run with:
```bash
docker-compose up -d
```

Update .env:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=signbridge
DB_PASSWORD=password
DB_NAME=signbridge
```

### Option 3: Use SQLite (Simpler Alternative)

If MySQL continues to cause issues, you can modify the backend to use SQLite instead:

1. Install SQLite3:
```bash
npm install sqlite3
```

2. Update database configuration (not recommended for production)

## Testing Your Setup

After fixing the issue, test your setup:

1. **Run diagnostics:**
```bash
npm run diagnose-db
```

2. **Initialize database:**
```bash
npm run init-db
```

3. **Start the server:**
```bash
npm run dev
```

4. **Test API endpoint:**
```bash
curl http://localhost:5000/health
```

## Getting Help

If you're still having issues:

1. Run the diagnostic script and share the output
2. Check MySQL error logs:
   - Windows: `C:\ProgramData\MySQL\MySQL Server 8.0\Data\*.err`
   - macOS/Linux: `/var/log/mysql/error.log`
3. Ensure all prerequisites are installed
4. Try the alternative solutions above

## Environment File Template

Create a `.env` file in the backend directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=signbridge

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret for authentication
JWT_SECRET=your_super_secret_jwt_key_here

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

Remember to replace `your_mysql_password_here` with your actual MySQL password!
