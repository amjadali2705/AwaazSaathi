
FROM golang:1.26-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -o awaazsaathi ./cmd/server

FROM alpine:3.22

RUN apk add --no-cache ca-certificates tzdata

WORKDIR /data

COPY --from=builder /app/awaazsaathi /usr/local/bin/awaazsaathi

EXPOSE 8080

CMD ["/usr/local/bin/awaazsaathi"]
