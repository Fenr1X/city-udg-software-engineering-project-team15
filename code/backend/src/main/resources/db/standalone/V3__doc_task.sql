CREATE TABLE doc_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    doc_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    assignee VARCHAR(64),
    due_date DATE,
    status VARCHAR(16) NOT NULL DEFAULT 'todo',
    source VARCHAR(16) NOT NULL DEFAULT 'llm',
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE(doc_id, title)
);
CREATE INDEX idx_doc_status ON doc_task(doc_id, status);
