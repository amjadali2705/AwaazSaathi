package main

import (
	"log"
	"net/http"

	"awaazsaathi/backend/internal/database"

	"github.com/gin-gonic/gin"
)

func main() {
	// Initialize SQLite database.
	db, err := database.InitDB()
	if err != nil {
		log.Fatal("Failed to initialize database:", err)
	}
	defer db.Close()

	router := gin.Default()

	// Health check API.
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "success",
			"message": "AwaazSaathi backend is running!",
		})
	})

	log.Println("Starting AwaazSaathi backend on :8080")

	if err := router.Run(":8080"); err != nil {
		log.Fatal(err)
	}
}
