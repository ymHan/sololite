#!/bin/bash

echo "🔍 Listing all columns in all databases..."
echo ""

for db in auth_service admin_service camera_service partner_service bullmq_service wza_service file_upload_service saga_service; do
    echo "========================================="
    echo "📊 $db"
    echo "========================================="
    docker exec sololite-postgres-master psql -U postgres -d "$db" -t -c "
        SELECT
            table_schema || '.' || table_name || '.' || column_name as full_column_path
        FROM information_schema.columns
        WHERE table_schema NOT IN ('pg_catalog', 'information_schema', 'public')
        ORDER BY table_schema, table_name, ordinal_position;
    " | grep -v '^$'
    echo ""
done

echo "✨ Complete!"

