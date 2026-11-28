package database

import (
	"database/sql"
	"log"

	_ "modernc.org/sqlite"
)

func InitDB() (*sql.DB, error) {
	db, err := sql.Open("sqlite", "./awaazsaathi.db")
	if err != nil {
		return nil, err
	}

	// Verify database connectivity.
	if err := db.Ping(); err != nil {
		db.Close()
		return nil, err
	}

	query := `
	CREATE TABLE IF NOT EXISTS transactions (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		type TEXT NOT NULL CHECK(type IN ('sale', 'purchase')),
		amount_paise INTEGER NOT NULL CHECK(amount_paise > 0),
		description TEXT NOT NULL DEFAULT '',
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	`

	if _, err := db.Exec(query); err != nil {
		db.Close()
		return nil, err
	}

	log.Println("SQLite database initialized successfully")

	return db, nil
}
