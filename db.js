import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = "myLocationApp.sqlite";
let _db = null;

export function openDB() {
  if (!_db) {
    // Abre ou cria o arquivo de banco de dados
    _db = SQLite.openDatabaseSync(DATABASE_NAME);
    
    // Cria a tabela utilizando uma transação síncrona de proteção
    _db.withTransactionSync(() => {
      _db.execSync(`
        CREATE TABLE IF NOT EXISTS localizacoes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          latitude REAL NOT NULL,
          longitude REAL NOT NULL,
          timestamp TEXT NOT NULL
        );
      `);
    });
  }
  return _db;
}