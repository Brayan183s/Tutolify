import mysql from 'mysql2/promise';

export function createPool(config) {
  return mysql.createPool(config.db);
}
