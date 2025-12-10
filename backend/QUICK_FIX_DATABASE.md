# Quick Database Fix

The database connection is failing with "Access denied for user 'root'@'localhost'". Here are the quickest solutions:

## Option 1: Use XAMPP (Recommended for Windows)

1. Download and install XAMPP from https://www.apachefriends.org/
2. Start XAMPP Control Panel
3. Start MySQL service
4. Open phpMyAdmin (http://localhost/phpmyadmin)
5. Create database named `signbridge`
6. Update `.env` file:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=signbridge
   ```

## Option 2: Fix MySQL Password

1. Open Command Prompt as Administrator
2. Stop MySQL: `net stop mysql`
3. Start MySQL in safe mode: `mysqld --skip-grant-tables`
4. Open new Command Prompt and connect: `mysql -u root`
5. Reset password:
   ```sql
   USE mysql;
   UPDATE user SET authentication_string=PASSWORD('') WHERE User='root';
   FLUSH PRIVILEGES;
   EXIT;
   ```
6. Restart MySQL: `net start mysql`

## Option 3: Use Docker (Advanced)

Create `docker-compose.yml` in backend folder:
```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    container_name: signbridge-mysql
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: signbridge
    ports:
      - "3306:3306"
```

Run: `docker-compose up -d`

Update `.env`:
```env
DB_PASSWORD=rootpassword
```

## Test Your Fix

After fixing, run:
```bash
cd backend
npm run test-db
```

If successful, run:
```bash
npm run init-db
npm run dev
```
