CREATE TABLE users(
    user_id UUID PRIMARY KEY REFERENCES auth.users(id)
);

CREATE TABLE shift_recruitments(
    recruitment_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    deadline TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT  NULL DEFAULT now(),
    status VARCHAR(100) NOT NULL,
    CHECK (status IN ('OPEN', 'CLOSED', 'PUBLISHED'))
);

CREATE TABLE recruitment_admins(
    user_id UUID NOT NULL,
    recruitment_id INT NOT NULL,
    PRIMARY KEY(user_id,recruitment_id),
    FOREIGN KEY(user_id) REFERENCES users(user_id),
    FOREIGN KEY(recruitment_id) REFERENCES shift_recruitments(recruitment_id)
);
CREATE TABLE departments(
    department_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recruitment_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    FOREIGN KEY(recruitment_id) REFERENCES shift_recruitments(recruitment_id),
    UNIQUE(recruitment_id,name)

);

CREATE TABLE event_day(
    day_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recruitment_id INT NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    FOREIGN KEY(recruitment_id) REFERENCES shift_recruitments(recruitment_id),
    UNIQUE (recruitment_id, date),
    CHECK (start_time < end_time)
);

CREATE TABLE members(
    member_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recruitment_id INT NOT NULL,
    department_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    FOREIGN KEY(recruitment_id) REFERENCES shift_recruitments(recruitment_id),
    FOREIGN KEY(department_id) REFERENCES departments(department_id),
    CHECK (role IN ('GENERAL', 'LEADER'))
);



CREATE TABLE time_slots(
    time_slot_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    start_time TIME NOT NULL,
    day_id INT NOT NULL,
    FOREIGN KEY(day_id) REFERENCES event_day(day_id),
    UNIQUE(day_id start_time)
);

CREATE TABLE work_slots(
    work_slot_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    department_id INT NOT NULL,
    time_slot_id INT NOT NULL,
    required_members INT NOT NULL,
    required_leaders INT NOT NULL,
    FOREIGN KEY(department_id) REFERENCES departments(department_id),
    FOREIGN KEY(time_slot_id) REFERENCES time_slots(time_slot_id),
    UNIQUE(time_slot_id,department_id),
    CHECK(required_members>=0),
    CHECK(required_leaders>=0),
    CHECK(required_members>=required_leaders)
);

CREATE TABLE availabilities(
    member_id INT NOT NULL,
    time_slot_id INT NOT NULL,
    PRIMARY KEY(member_id,time_slot_id),
    FOREIGN KEY(time_slot_id) REFERENCES time_slots(time_slot_id),
    FOREIGN KEY(member_id) REFERENCES members(member_id)
);

CREATE TABLE assignments(
    member_id INT NOT NULL,
    work_slot_id INT NOT NULL,
    PRIMARY KEY(member_id,work_slot_id),
    FOREIGN KEY(work_slot_id) REFERENCES work_slots(work_slot_id),
    FOREIGN KEY(member_id) REFERENCES members(member_id)

);

CREATE TABLE preferred_coworkers(
    member_id INT NOT NULL,
    preferred_member_id INT NOT NULL,
    PRIMARY KEY(member_id,preferred_member_id),
    FOREIGN KEY(member_id) REFERENCES members(member_id),
    FOREIGN KEY(preferred_member_id) REFERENCES members(member_id),
    CHECK (member_id <> preferred_member_id)
);

