CREATE DATABASE nodejs_db;
USE nodejs_db;

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL
);

INSERT INTO products (name, price) VALUES
('Suspicious Gummies', 19.99),
('Funny Looking leaf', 10.99),
('Yummy Biscuits', 10.99),
('Black Tar', 0.96),
('Blue Crystals', 6.50),
('Vroom Vroom powder', 100.24),
('smokey sticks', 29.99),
('smokey sticks (acoustic)', 60.00),
('Flour', 199.99);
