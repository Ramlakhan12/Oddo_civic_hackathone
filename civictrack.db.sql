BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS flags (
	id INTEGER NOT NULL, 
	issue_id INTEGER NOT NULL, 
	flagger_id INTEGER, 
	reason VARCHAR(100) NOT NULL, 
	details TEXT, 
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
	PRIMARY KEY (id), 
	FOREIGN KEY(issue_id) REFERENCES issues (id), 
	FOREIGN KEY(flagger_id) REFERENCES users (id)
);
CREATE TABLE IF NOT EXISTS issue_status_logs (
	id INTEGER NOT NULL, 
	issue_id INTEGER NOT NULL, 
	old_status VARCHAR(11), 
	new_status VARCHAR(11) NOT NULL, 
	comment TEXT, 
	changed_by INTEGER, 
	changed_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
	PRIMARY KEY (id), 
	FOREIGN KEY(issue_id) REFERENCES issues (id), 
	FOREIGN KEY(changed_by) REFERENCES users (id)
);
CREATE TABLE IF NOT EXISTS issues (
	id INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT NOT NULL, 
	category VARCHAR(13) NOT NULL, 
	status VARCHAR(11), 
	latitude FLOAT NOT NULL, 
	longitude FLOAT NOT NULL, 
	address VARCHAR(500), 
	reporter_id INTEGER, 
	is_anonymous BOOLEAN, 
	photos TEXT, 
	is_hidden BOOLEAN, 
	flag_count INTEGER, 
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
	updated_at DATETIME, 
	resolved_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(reporter_id) REFERENCES users (id)
);
CREATE TABLE IF NOT EXISTS users (
	id INTEGER NOT NULL, 
	email VARCHAR, 
	username VARCHAR, 
	hashed_password VARCHAR, 
	is_verified BOOLEAN, 
	is_admin BOOLEAN, 
	is_banned BOOLEAN, 
	latitude FLOAT, 
	longitude FLOAT, 
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
	updated_at DATETIME, 
	PRIMARY KEY (id)
);
INSERT INTO "users" ("id","email","username","hashed_password","is_verified","is_admin","is_banned","latitude","longitude","created_at","updated_at") VALUES (1,'user@example.com','string','$2b$12$hX7LdMofqdM62r59pcPe8eW/.DN6e7f7FdqlavEtoBqL7pFi7xM12',0,0,0,-90.0,-180.0,'2025-08-02 10:41:04',NULL);
CREATE INDEX ix_flags_id ON flags (id);
CREATE INDEX ix_issue_status_logs_id ON issue_status_logs (id);
CREATE INDEX ix_issues_category ON issues (category);
CREATE INDEX ix_issues_created_at ON issues (created_at);
CREATE INDEX ix_issues_id ON issues (id);
CREATE INDEX ix_issues_latitude ON issues (latitude);
CREATE INDEX ix_issues_longitude ON issues (longitude);
CREATE INDEX ix_issues_status ON issues (status);
CREATE INDEX ix_issues_title ON issues (title);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE INDEX ix_users_id ON users (id);
CREATE UNIQUE INDEX ix_users_username ON users (username);
COMMIT;
