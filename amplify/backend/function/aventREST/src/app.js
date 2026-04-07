/*
Copyright 2017 - 2017 Amazon.com, Inc. or its affiliates. All Rights Reserved.
Licensed under the Apache License, Version 2.0 (the "License"). You may not use this file except in compliance with the License. A copy of the License is located at
    http://aws.amazon.com/apache2.0/
or in the "license" file accompanying this file. This file is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and limitations under the License.
*/

const mysql = require("mysql2/promise");
const express = require("express");
const axios = require("axios");
const qs = require("qs");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const awsServerlessExpressMiddleware = require("aws-serverless-express/middleware");
const blurhash = require("blurhash");
const sharp = require("sharp");
// Set your secret key. Remember to switch to your live secret key in production.
// See your keys here: https://dashboard.stripe.com/apikeys
const stripe = require("stripe")(
  "***REMOVED***"
);

const MYSQL_HOST = process.env.MYSQL_HOST;
const MYSQL_USER = process.env.MYSQL_USER;
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD;
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || "Avent";
const AUTH_TOKEN = process.env.AUTH_TOKEN;

// declare a new express app
const app = express();
app.use(bodyParser.json());
app.use(awsServerlessExpressMiddleware.eventContext());

// Enable CORS for all methods
app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "*");
  next();
});

// const connection = mysql.createConnection({
//   host: MYSQL_HOST,
//   port: 3306,
//   user: MYSQL_USER,
//   password: MYSQL_PASSWORD,
//   database: MYSQL_DATABASE,
//   multipleStatements: true,
// });

const pool = mysql.createPool({
  host: MYSQL_HOST,
  port: 3306,
  user: MYSQL_USER,
  password: MYSQL_PASSWORD,
  database: MYSQL_DATABASE,
  multipleStatements: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// connection.connect((error) => {
//   if (error) throw error;
//   console.log("Connected to MySQL database!");
// });

/**********************
 * Example get method *
 **********************/

app.get("/aventapi", function (req, res) {
  // Add your code here
  res.json({ success: "get call succeed!", url: req.url });
});

app.get("/aventapi/create-business-stripe-account", async function (req, res) {
  const connection = await pool.getConnection();

  let return_url = req.query.return_url;
  let refresh_url = req.query.refresh_url;

  const account = await stripe.accounts.create({
    type: "express",
  });
  console.log(account);
  const accountLink = await stripe.accountLinks.create({
    account: account.id,
    refresh_url: refresh_url,
    return_url: return_url,
    type: "account_onboarding",
  });
  res.json({ accountLink: accountLink });
  connection.release();
});

app.get("/aventapi/getUserPlans", async function (req, res) {
  const connection = await pool.getConnection();

  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;

  // Add your code here
  await connection
    .query(
      `SELECT p.id as plan_id, es.start_date_time, es.end_date_time, es.id as event_id, e.event_name, e.picture_key, e.host_id, es.status_id, e.blurhash
    FROM plans p
    INNER JOIN event_schedule es ON es.id = p.event_schedule_id
    INNER JOIN events e ON e.id = es.event_id
    WHERE p.user_id=${connection.escape(userId)}
    ORDER BY es.start_date_time ASC
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get(
  "/aventapi/user_notifications-unseen-userId",
  async function (req, res) {
    const connection = await pool.getConnection();

    let userId = req.query.id;
    // Add your code here
    await connection
      .query(
        `SELECT * FROM user_notifications WHERE notification_status_id=1 AND user_id=${connection.escape(
          userId
        )} LIMIT 1;
    `
      )
      .then(([rows]) => {
        res.json({ data: rows });
      })
      .catch((error) => {
        res.json({ data: [] });
        throw error;
      });
    connection.release();
  }
);

app.get("/aventapi/cancelled_events-event_id", async function (req, res) {
  const connection = await pool.getConnection();

  let event_id = req.query.event_id;
  let date = req.query.date;

  await connection
    .query(
      `SELECT * FROM cancelled_events WHERE event_id=${connection.escape(
        event_id
      )} AND date=${connection.escape(date)} LIMIT 1;
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getWeeklyEvents", async function (req, res) {
  const connection = await pool.getConnection();

  let userId = req.query.id;
  // Add your code here
  await connection
    .query(
      `SELECT 
      dow.day,
      e.id as event_id,
      dow.id as day_of_week_id,
      e.event_name,
      e.description,
      e.picture_key as event_picture,
      (
        SELECT start_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS start_date_time,
      (
        SELECT end_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS end_date_time,
      (
        SELECT status_id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS status_id,
      (
        SELECT id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS event_schedule_id
      FROM events e 
      INNER JOIN event_days_of_week edow ON edow.event_id=e.id
      INNER JOIN days_of_week dow ON edow.day_of_week_id=dow.id
      WHERE e.host_id=${connection.escape(userId)}
      ORDER BY dow.id;
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/new-events-today", async function (req, res) {
  const connection = await pool.getConnection();
  let day_of_week_id = req.query.day_of_week_id;
  let latitudeSub = req.query.latitudeSub;
  let latitudeAdd = req.query.latitudeAdd;
  let longitudeSub = req.query.longitudeSub;
  let longitudeAdd = req.query.longitudeAdd;

  // Add your code here
  // SELECT es.id, es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description
  //     , e.host_id, e.picture_key, e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag), e.blurhash
  await connection
    .query(
      `
      SELECT 
      dow.day,
      e.id as event_id,
      dow.id as day_of_week_id,
      e.event_name,
      e.description,
      e.picture_key,
      e.location,
      b.latitude,
      b.longitude,
      b.username,
      b.address,
      GROUP_CONCAT(tag_id),
      GROUP_CONCAT(tag),
      e.blurhash,
      (
        SELECT start_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS start_date_time,
      (
        SELECT end_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS end_date_time,
      (
        SELECT status_id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS status_id,
      (
        SELECT id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS id
      FROM events e 
      INNER JOIN event_days_of_week edow ON edow.event_id=e.id
      INNER JOIN days_of_week dow ON edow.day_of_week_id=dow.id
      INNER JOIN businesses b ON e.host_id=b.id
      LEFT JOIN event_tags et on e.id=et.event_id
      LEFT JOIN tags t on et.tag_id=t.id
      WHERE edow.day_of_week_id=${connection.escape(day_of_week_id)}
      AND (e.latitude BETWEEN ${connection.escape(
        latitudeSub
      )} AND ${connection.escape(latitudeAdd)})
      AND (e.longitude BETWEEN ${connection.escape(
        longitudeSub
      )} AND ${connection.escape(longitudeAdd)})
      GROUP BY e.id
      ORDER BY dow.id;
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/new-events-today-all", async function (req, res) {
  const connection = await pool.getConnection();
  let day_of_week_id = req.query.day_of_week_id;

  // Add your code here

  // SELECT es.id, es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description
  //     , e.host_id, e.picture_key, e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag), e.blurhash
  await connection
    .query(
      `SELECT 
      dow.day,
      e.id as event_id,
      dow.id as day_of_week_id,
      e.event_name,
      e.description,
      e.picture_key,
      e.location,
      b.latitude,
      b.longitude,
      b.username,
      b.address,
      GROUP_CONCAT(tag_id),
      GROUP_CONCAT(tag),
      e.blurhash,
      (
        SELECT start_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS start_date_time,
      (
        SELECT end_date_time FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS end_date_time,
      (
        SELECT status_id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS status_id,
      (
        SELECT id FROM event_schedule
          WHERE event_id=e.id
          ORDER BY date DESC
          LIMIT 1
      ) AS id
      FROM events e 
      INNER JOIN event_days_of_week edow ON edow.event_id=e.id
      INNER JOIN days_of_week dow ON edow.day_of_week_id=dow.id
      INNER JOIN businesses b ON e.host_id=b.id
      LEFT JOIN event_tags et on e.id=et.event_id
      LEFT JOIN tags t on et.tag_id=t.id
      WHERE edow.day_of_week_id=${connection.escape(day_of_week_id)}
      GROUP BY e.id
      ORDER BY dow.id;
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get(
  "/aventapi/business_notifications-unseen-userId",
  async function (req, res) {
    const connection = await pool.getConnection();
    let businessId = req.query.id;
    // Add your code here
    await connection
      .query(
        `SELECT * FROM business_notifications WHERE notification_status_id=1 AND business_id=${connection.escape(
          businessId
        )} LIMIT 1;
    `
      )
      .then(([rows]) => {
        res.json({ data: rows });
      })
      .catch((error) => {
        res.json({ data: [] });
        throw error;
      });
    connection.release();
  }
);

app.get("/aventapi/user_notifications-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;

  // Add your code here
  await connection
    .query(
      `
    SELECT un.notification_type_id, un.created_at, u.id as sender_id, u.picture_key, u.username, un.id as notification_id, u.blurhash 
    FROM user_notifications un
    INNER JOIN users u ON u.id=un.sender_id
    WHERE un.user_id=${connection.escape(userId)}
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get(
  "/aventapi/business_notifications-businessId",
  async function (req, res) {
    const connection = await pool.getConnection();
    let businessId = req.query.id;
    let offset = req.query.offset ? parseInt(req.query.offset) : 0;
    let limit = req.query.limit ? parseInt(req.query.limit) : 100;
    // Add your code here
    await connection
      .query(
        `
    SELECT bn.notification_type_id, bn.created_at, u.id as sender_id, u.picture_key, u.username, u.blurhash 
    FROM business_notifications bn
    INNER JOIN users u ON u.id=bn.sender_id
    WHERE bn.business_id=${connection.escape(businessId)}
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
      )
      .then(([rows]) => {
        res.json({ data: rows });
      })
      .catch((error) => {
        res.json({ data: [] });
        throw error;
      });
    connection.release();
  }
);

app.get("/aventapi/getUserUpcoming", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;
  // Add your code here
  await connection
    .query(
      `SELECT es.id as event_id, es.date, es.start_date_time, es.end_date_time, es.status_id
    , e.event_name, e.host_id, e.picture_key, e.blurhash
    FROM event_schedule es
    INNER JOIN events e ON e.id=es.event_id
    WHERE e.host_id=${connection.escape(userId)} AND NOW()<es.end_date_time
    AND e.is_recurring=0
    ORDER BY es.start_date_time ASC
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/checkInFeed-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.user_id;
  let start_date_time = req.query.start_date_time;
  let end_date_time = req.query.end_date_time;
  // Add your code here
  await connection
    .query(
      `
      SELECT cip.id as post_id, cip.user_id, cip.event_schedule_id, cip.created_at, e.event_name, e.picture_key as event_picture, e.blurhash as event_blurhash
      , b.id as business_id, b.username as business_username 
      , u.id as user_id, u.username as user_username, u.picture_key as user_profile_picture, u.blurhash as user_blurhash 
      FROM check_in_posts cip 
      INNER JOIN event_schedule es ON cip.event_schedule_id = es.id
      INNER JOIN events e ON es.event_id = e.id 
      INNER JOIN businesses b ON e.host_id = b.id
      INNER JOIN users u ON cip.user_id = u.id 
      WHERE cip.user_id IN 
      (
        SELECT f.friend_id
        FROM friends f
        INNER JOIN users u ON f.friend_id=u.id
        WHERE f.user_id = ${connection.escape(userId)} AND f.friends_status_id=2
        UNION 
        SELECT f.user_id
        FROM friends f
        INNER JOIN users u ON f.user_id=u.id
        WHERE f.friend_id = ${connection.escape(
          userId
        )} AND f.friends_status_id=2
      )
      AND cip.created_at<=${connection.escape(end_date_time)}
      AND cip.created_at>=${connection.escape(start_date_time)}
      ORDER BY cip.created_at DESC
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/selfCheckIn-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.user_id;
  let start_date_time = req.query.start_date_time;
  let end_date_time = req.query.end_date_time;
  // Add your code here
  await connection
    .query(
      `
      SELECT cip.id as post_id, cip.user_id, cip.event_schedule_id, cip.created_at, e.event_name, e.picture_key as event_picture, e.blurhash as event_blurhash
      , b.id as business_id, b.username as business_username 
      , u.id as user_id, u.username as user_username, u.picture_key as user_profile_picture, u.blurhash as user_blurhash 
      FROM check_in_posts cip 
      INNER JOIN event_schedule es ON cip.event_schedule_id = es.id
      INNER JOIN events e ON es.event_id = e.id 
      INNER JOIN businesses b ON e.host_id = b.id
      INNER JOIN users u ON cip.user_id = u.id 
      WHERE cip.user_id = ${connection.escape(userId)}
      AND cip.created_at<=${connection.escape(end_date_time)}
      AND cip.created_at>=${connection.escape(start_date_time)}
      ORDER BY cip.created_at DESC
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUserAttended", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  // Add your code here
  await connection
    .query(
      `SELECT es.id as event_id, es.start_date_time, es.end_date_time, e.event_name, e.picture_key, e.blurhash
    FROM attended_events ae
    INNER JOIN event_schedule es ON es.id = ae.event_id
    INNER JOIN events e ON es.event_id = e.id
    WHERE ae.user_id=${connection.escape(userId)}
    ORDER BY es.start_date_time DESC
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/followers-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;
  // Add your code here
  await connection
    .query(
      `
    SELECT f.created_at, u.user_type_id, u.username, u.picture_key, u.id as friend_user_id, f.id as following_id, u.blurhash
    FROM followings f
    INNER JOIN users u ON u.id = f.user_id  
    WHERE f.business_id=${connection.escape(userId)}
    ORDER BY username ASC
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)}
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/notification_tokens-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  // Add your code here
  await connection
    .query(
      `SELECT * FROM notification_tokens WHERE user_id=${connection.escape(
        userId
      )};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/notification_tokens-businessId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  // Add your code here
  await connection
    .query(
      `SELECT * FROM notification_tokens WHERE business_id=${connection.escape(
        userId
      )};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/notification_tokens-token", async function (req, res) {
  const connection = await pool.getConnection();
  let token = req.query.token;
  // Add your code here
  await connection
    .query(
      `SELECT * FROM notification_tokens WHERE token=${connection.escape(
        token
      )};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/attended_events-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 50;

  // Add your code here
  await connection
    .query(
      `
    SELECT es.start_date_time, es.end_date_time, es.status_id, es.id as event_id
    , e.event_name, e.picture_key, e.blurhash
    FROM attended_events ae
    INNER JOIN event_schedule es ON es.id = ae.event_schedule_id
    INNER JOIN events e ON e.id = es.event_id
    WHERE ae.user_id=${connection.escape(userId)}
    ORDER BY es.start_date_time DESC
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/users-search", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let search_field = "%" + req.query.search_field + "%";
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 50;

  // Add your code here
  await connection
    .query(
      `
    SELECT * FROM users WHERE id!=${connection.escape(
      userId
    )} AND search_field LIKE ${connection.escape(search_field)}
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/businesses-search", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let search_field = "%" + req.query.search_field + "%";
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 50;

  // Add your code here
  await connection
    .query(
      `
    SELECT * FROM businesses WHERE accepted=1 AND id!=${connection.escape(
      userId
    )} AND search_field LIKE ${connection.escape(search_field)}
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)};
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/events-search", async function (req, res) {
  const connection = await pool.getConnection();
  let endDateTime = req.query.endDateTime;
  let status = req.query.status;
  let id_offset = req.query.status;
  let latitudeSub = req.query.latitudeSub;
  let latitudeAdd = req.query.latitudeAdd;
  let longitudeSub = req.query.longitudeSub;
  let longitudeAdd = req.query.longitudeAdd;
  let search_field = "%" + req.query.search_field + "%";
  // Add your code here
  await connection
    .query(
      `
    SELECT es.id, es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description, e.host_id, e.picture_key
      , e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag), e.blurhash 
      FROM event_schedule es 
      INNER JOIN events e ON es.event_id=e.id 
      INNER JOIN businesses b ON e.host_id=b.id
      INNER JOIN event_tags et on es.event_id=et.event_id
      INNER JOIN tags t on et.tag_id=t.id
      LEFT JOIN cancelled_events ce ON ce.date=es.date AND e.id=ce.event_id
      WHERE es.end_date_time<=${connection.escape(endDateTime)}
      AND es.status_id!=${connection.escape(status)}
      AND (e.latitude BETWEEN ${connection.escape(
        latitudeSub
      )} AND ${connection.escape(latitudeAdd)})
      AND (e.longitude BETWEEN ${connection.escape(
        longitudeSub
      )} AND ${connection.escape(longitudeAdd)})
      AND e.search_field LIKE ${connection.escape(search_field)}
      AND es.event_id>${connection.escape(id_offset)}
      AND ISNULL(ce.id)
      GROUP BY event_id
      ORDER BY event_id
      LIMIT 30;
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/followings-userId", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;
  // Add your code here
  await connection
    .query(
      `SELECT f.created_at, b.user_type_id, b.username, b.picture_key, b.id as friend_user_id, f.id as following_id, b.blurhash
    FROM followings f
    INNER JOIN businesses b ON b.id = f.business_id  
    WHERE f.user_id=${connection.escape(userId)}
    ORDER BY username ASC
    LIMIT ${connection.escape(offset)}, ${connection.escape(limit)}
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get(
  "/aventapi/friend_notification_tokens-userId",
  async function (req, res) {
    const connection = await pool.getConnection();
    let userId = req.query.id;

    await connection
      .query(
        `SELECT nt.token
      FROM friends f
      INNER JOIN notification_tokens nt ON nt.user_id = f.friend_id
      WHERE f.user_id = ${connection.escape(userId)} AND f.friends_status_id=2
      UNION 
      SELECT nt.token
      FROM friends f
      INNER JOIN notification_tokens nt ON nt.user_id = f.user_id
      WHERE f.friend_id = ${connection.escape(userId)} AND f.friends_status_id=2
    `
      )
      .then(([rows]) => {
        res.json({ data: rows });
      })
      .catch((error) => {
        res.json({ data: [] });
        throw error;
      });
    connection.release();
  }
);

app.get(
  "/aventapi/followers_notification_tokens-userId",
  async function (req, res) {
    const connection = await pool.getConnection();
    let userId = req.query.id;

    await connection
      .query(
        `SELECT nt.token 
        FROM Avent.followings f
        INNER JOIN notification_tokens nt ON nt.user_id = f.user_id 
        WHERE f.business_id=${connection.escape(userId)};`
      )
      .then(([rows]) => {
        res.json({ data: rows });
      })
      .catch((error) => {
        res.json({ data: [] });
        throw error;
      });
    connection.release();
  }
);

app.get("/aventapi/getUserFriends", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let limit = req.query.limit ? parseInt(req.query.limit) : 100;

  // Add your code here
  await connection
    .query(
      `SELECT u.username, u.picture_key, u.user_type_id, f.created_at, u.id as friend_user_id, f.id as friendship_id, u.blurhash
    FROM friends f
    INNER JOIN users u ON f.friend_id=u.id
    WHERE f.user_id = ${connection.escape(userId)} AND f.friends_status_id=2
    UNION 
    SELECT u.username, u.picture_key, u.user_type_id, f.created_at, u.id as friend_user_id, f.id as friendship_id, u.blurhash
    FROM friends f
    INNER JOIN users u ON f.user_id=u.id
    WHERE f.friend_id = ${connection.escape(userId)} AND f.friends_status_id=2
    ORDER BY username ASC
    LIMIT  ${connection.escape(offset)}, ${connection.escape(limit)}
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUserById", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let currentUserId = req.query.currentUserId;
  // Add your code here
  await connection
    .query(
      `SELECT u.id, u.email, u.name, u.user_type_id, u.picture_key, u.username, u.bio, u.blurhash, 
    (SELECT COUNT(*) FROM friends WHERE (user_id=${connection.escape(
      userId
    )} OR friend_id=${connection.escape(
        userId
      )}) AND friends_status_id=2 ) as friend_count, (SELECT COUNT(*) FROM attended_events WHERE user_id=${connection.escape(
        userId
      )}) as attended_count, (SELECT COUNT(*) FROM followings WHERE user_id=${connection.escape(
        userId
      )}) as following_count 
    , f.friends_status_id as friendship_status_id    
    , (f.user_id=u.id) as friend_request_sender
    , f.id as friendship_id
    FROM Avent.users u
    LEFT JOIN friends f ON (f.friend_id=${connection.escape(
      userId
    )} AND f.user_id=${connection.escape(currentUserId)}) 
      OR (f.friend_id=${connection.escape(
        currentUserId
      )} AND f.user_id=${connection.escape(userId)})
    WHERE u.id=${connection.escape(userId)} 
    LIMIT 1;`
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getBusinessById", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.query.id;
  let currentUserId = req.query.currentUserId;

  // Add your code here
  await connection
    .query(
      `SELECT b.email, b.username, b.user_type_id, b.address, b.phone_number
        , b.business_type, b.picture_key, b.website_url, b.accepted, b.bio, b.blurhash
        , (SELECT COUNT(*) FROM followings WHERE business_id=${connection.escape(
          userId
        )}) as follower_count
        , f.id as following_id
        FROM businesses b
        LEFT JOIN followings f ON f.user_id=${connection.escape(
          currentUserId
        )} AND f.business_id=b.id 
        WHERE b.id=${connection.escape(userId)}
        LIMIT 1;
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUser", async function (req, res) {
  const connection = await pool.getConnection();
  let email = req.query.email;
  // Add your code here
  await connection
    .query(
      `SELECT id, email, name, user_type_id, picture_key, username, bio, NULL as address, NULL as accepted, checked_in_event_id, blurhash
    FROM users 
    WHERE email=${connection.escape(email)} OR username=${connection.escape(
        email
      )}
    UNION
    SELECT id, email, NULL as name, user_type_id, picture_key, username, bio, address, accepted, NULL as checked_in_event_id, blurhash
    FROM businesses
    WHERE email=${connection.escape(email)} OR username=${connection.escape(
        email
      )}
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUserByEmail", async function (req, res) {
  const connection = await pool.getConnection();
  let email = req.query.email;
  // Add your code here
  await connection
    .query(
      `SELECT id, email, name, NULL as address, user_type_id, picture_key, username, bio, NULL as accepted, checked_in_event_id
    FROM users 
    WHERE email=${connection.escape(email)} 
    UNION
    SELECT id, email, NULL as name, address, user_type_id, picture_key, username, bio, accepted, NULL as checked_in_event_id
    FROM businesses
    WHERE email=${connection.escape(email)} 
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUserByPhoneNum", async function (req, res) {
  const connection = await pool.getConnection();
  let phone_num = req.query.phone_num;
  // Add your code here
  await connection
    .query(
      `SELECT id, email, name, user_type_id, picture_key, username, bio, checked_in_event_id, phone_num
    FROM users 
    WHERE phone_num=${connection.escape(phone_num)}
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getUserByUsername", async function (req, res) {
  const connection = await pool.getConnection();
  let username = req.query.username;
  // Add your code here
  await connection
    .query(
      `SELECT id, email, name, user_type_id, picture_key, username, bio 
    FROM users 
    WHERE username=${connection.escape(username)} 
    UNION
    SELECT id, email, NULL as name, user_type_id, picture_key, username, bio 
    FROM businesses
    WHERE email=${connection.escape(username)} 
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/event_schedule", async function (req, res) {
  const connection = await pool.getConnection();
  let event_schedule_id = req.query.event_schedule_id;
  let current_user_id = req.query.current_user_id ?? null;
  // Add your code here
  await connection
    .query(
      `
    SELECT es.event_id, es.start_date_time, es.end_date_time, e.event_name, e.picture_key, e.host_id, e.blurhash as event_blurhash
    , e.location, e.latitude, e.longitude, e.timezone, b.picture_key as host_picture_key, b.blurhash as host_blurhash, b.username as host_username, e.is_recurring
    , b.username, e.description, GROUP_CONCAT(DISTINCT t.tag) as tags, GROUP_CONCAT(DISTINCT dow.id ORDER BY dow.id) as recurrence_days
    , (SELECT COUNT(*) FROM user_check_ins WHERE event_schedule_id=${connection.escape(
      event_schedule_id
    )} ) as check_in_count
    , (SELECT COUNT(*) FROM plans WHERE event_schedule_id=${connection.escape(
      event_schedule_id
    )}) as plan_count
    , (SELECT COUNT(*) FROM attended_events WHERE event_schedule_id=${connection.escape(
      event_schedule_id
    )}) as attended_count
    , uci.id as checked_in_id
    , p.id as plan_id
    FROM event_schedule es
    INNER JOIN events e ON e.id = es.event_id
    INNER JOIN businesses b ON e.host_id=b.id
    LEFT JOIN event_tags et ON et.event_id=e.id
    LEFT JOIN tags t ON et.tag_id=t.id
    LEFT JOIN event_days_of_week edow ON edow.event_id=e.id
    LEFT JOIN days_of_week dow ON edow.day_of_week_id=dow.id
    LEFT JOIN plans p ON p.event_schedule_id=es.id AND p.user_id=${connection.escape(
      current_user_id
    )}
    LEFT JOIN user_check_ins uci ON uci.event_schedule_id=es.id AND p.user_id=${connection.escape(
      current_user_id
    )}
    WHERE es.id=${connection.escape(event_schedule_id)}
    GROUP BY es.id;
    `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/getProfileInfo", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  var users;
  await connection
    .query("SELECT * FROM users")
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });

  connection.release();
});

app.get("/aventapi/events-today", async function (req, res) {
  const connection = await pool.getConnection();
  let start_date_time = req.query.start_date_time;
  let end_date_time = req.query.end_date_time;
  let status = req.query.status;
  let latitudeSub = req.query.latitudeSub;
  let latitudeAdd = req.query.latitudeAdd;
  let longitudeSub = req.query.longitudeSub;
  let longitudeAdd = req.query.longitudeAdd;

  // Add your code here
  await connection
    .query(
      `SELECT es.id, es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description
      , e.host_id, e.picture_key, e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag), e.blurhash 
      FROM event_schedule es 
      INNER JOIN events e ON es.event_id=e.id 
      INNER JOIN businesses b ON e.host_id=b.id
      LEFT JOIN event_tags et on es.event_id=et.event_id
      LEFT JOIN tags t on et.tag_id=t.id
      LEFT JOIN cancelled_events ce ON es.date=ce.date AND e.id=ce.event_id
      WHERE es.end_date_time<=${connection.escape(end_date_time)}
      AND es.end_date_time>=${connection.escape(start_date_time)}
      AND es.status_id!=${connection.escape(status)}
      AND (e.latitude BETWEEN ${connection.escape(
        latitudeSub
      )} AND ${connection.escape(latitudeAdd)})
      AND (e.longitude BETWEEN ${connection.escape(
        longitudeSub
      )} AND ${connection.escape(longitudeAdd)})
      AND ISNULL(ce.id) 
      GROUP BY event_id
      ORDER BY es.start_date_time ASC
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

app.get("/aventapi/events-today-all", async function (req, res) {
  const connection = await pool.getConnection();
  let start_date_time = req.query.start_date_time;
  let end_date_time = req.query.end_date_time;
  let status = req.query.status;

  // Add your code here
  await connection
    .query(
      `SELECT es.id, es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description
      , e.host_id, e.picture_key, e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag), e.blurhash 
      FROM event_schedule es 
      INNER JOIN events e ON es.event_id=e.id 
      INNER JOIN businesses b ON e.host_id=b.id
      LEFT JOIN event_tags et on es.event_id=et.event_id
      LEFT JOIN tags t on et.tag_id=t.id
      LEFT JOIN cancelled_events ce ON es.date=ce.date AND e.id=ce.event_id
      WHERE es.end_date_time<=${connection.escape(end_date_time)}
      AND es.end_date_time>=${connection.escape(start_date_time)}
      AND es.status_id!=${connection.escape(status)}
      AND ISNULL(ce.id)
      GROUP BY event_id
      ORDER BY es.start_date_time ASC
      `
    )
    .then(([rows]) => {
      res.json({ data: rows });
    })
    .catch((error) => {
      res.json({ data: [] });
      throw error;
    });
  connection.release();
});

// app.get("/aventapi/events-search", async function (req, res) {
//   let endDateTime = req.query.endDateTime;
//   let status = req.query.endDateTime;
//   let latitudeSub = req.query.latitudeSub;
//   let latitudeAdd = req.query.latitudeAdd;
//   let longitudeSub = req.query.longitudeSub;
//   let longitudeAdd = req.query.longitudeAdd;
//   let search_field = req.query.search_field;

//   // Add your code here
//   await connection.query(
//     `SELECT es.event_id, es.start_date_time, es.end_date_time, es.status_id, e.event_name, e.location, e.latitude, e.longitude, e.description, e.host_id, e.picture_key, e.ticket_required, e.ticket_price, b.username, b.address, b.latitude, b.longitude, GROUP_CONCAT(tag_id), GROUP_CONCAT(tag)
//       FROM event_schedule es
//       INNER JOIN events e ON es.event_id=e.id
//       INNER JOIN businesses b ON e.host_id=b.id
//       INNER JOIN event_tags et on es.event_id=et.event_id
//       INNER JOIN tags t on et.tag_id=t.id
//       WHERE es.end_date_time<=${connection.escape(endDateTime)}
//       AND es.status_id!=${connection.escape(status)}
//       AND (e.latitude BETWEEN ${connection.escape(
//         latitudeSub
//       )} AND ${connection.escape(latitudeAdd)})
//       AND (e.longitude BETWEEN ${connection.escape(
//         longitudeSub
//       )} AND ${connection.escape(longitudeAdd)})
//       AND e.search_field LIKE %${connection.escape(longitudeSub)}%
//       GROUP BY event_id;
//       `,
//     (err, rows) => {
//       if (err) {
//         res.json({ data: [] });
//         throw error;
//       }
//       console.log(rows);
//       res.json({ data: rows });
//     }
//   );
// });

// app.get('/aventapi/*', function(req, res) {
//   // Add your code here
//   res.json({success: 'Hey there cowboy', url: req.url});
// });

/****************************
 * Example post method *
 ****************************/

app.post("/aventapi", function (req, res) {
  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

app.post("/aventapi", function (req, res) {
  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

app.post("/aventapi/followings", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let business_id = req.body.business_id;
  let user_id = req.body.user_id;
  await connection
    .query(
      `
      INSERT INTO followings (user_id, business_id) VALUES (${connection.escape(
        user_id
      )}, ${connection.escape(business_id)});
      `
    )
    .then(([rows]) => {
      res.json({ success: true, newFollowingsId: rows.insertId });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/business_notifications", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let business_id = req.body.business_id;
  let user_id = req.body.user_id;
  await connection
    .query(
      `INSERT INTO business_notifications (business_id, sender_id, notification_type_id) VALUES (${connection.escape(
        business_id
      )}, ${connection.escape(user_id)}, 2);`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/cancelled_events", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let event_id = req.body.event_id;
  let date = req.body.date;

  await connection
    .query(
      `INSERT INTO cancelled_events (event_id, date) VALUES (${connection.escape(
        event_id
      )}, ${connection.escape(date)});`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/notification_tokens-update", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let id = req.body.id;
  let user_id = req.body.userId ?? null;
  let business_id = req.body.businessId ?? null;
  await connection
    .query(
      `UPDATE notification_tokens SET user_id=${connection.escape(
        user_id
      )}, business_id=${connection.escape(
        business_id
      )} WHERE id=${connection.escape(id)}`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post(
  "/aventapi/notification_tokens-update-token",
  async function (req, res) {
    const connection = await pool.getConnection();
    // Add your code here
    let token = req.body.token;
    let user_id = req.body.userId ?? null;
    let business_id = req.body.businessId ?? null;
    await connection
      .query(
        `UPDATE notification_tokens SET user_id=${connection.escape(
          user_id
        )}, business_id=${connection.escape(
          business_id
        )} WHERE token=${connection.escape(token)}`
      )
      .then(([rows]) => {
        res.json({ success: true });
      })
      .catch((error) => {
        res.json({ success: false });
        throw error;
      });
    connection.release();
  }
);

app.post("/aventapi/notification_tokens-insert", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let token = req.body.token;
  let user_id = req.body.userId ?? null;
  let business_id = req.body.businessId ?? null;
  await connection
    .query(
      `INSERT INTO notification_tokens (user_id, token, business_id) VALUES(${connection.escape(
        user_id
      )}, ${connection.escape(token)}, ${connection.escape(business_id)})`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/plans", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let event_schedule_id = req.body.event_schedule_id;
  await connection
    .query(
      `INSERT INTO plans (user_id, event_schedule_id) VALUES (${connection.escape(
        user_id
      )}, ${connection.escape(event_schedule_id)});`
    )
    .then(([rows]) => {
      res.json({ success: true, newPlanId: rows.insertId });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/user_check_ins", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let event_schedule_id = req.body.event_schedule_id;
  await connection
    .query(
      `
      START TRANSACTION;
      UPDATE users SET checked_in_event_id = ${connection.escape(
        event_schedule_id
      )} WHERE id=${connection.escape(user_id)};
      INSERT INTO check_in_posts (user_id, event_schedule_id) VALUES (${connection.escape(
        user_id
      )}, ${connection.escape(event_schedule_id)});
      COMMIT;
      `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/attended_events", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let event_schedule_id = req.body.event_schedule_id;
  await connection
    .query(
      `INSERT INTO attended_events (user_id, event_schedule_id) VALUES (${connection.escape(
        user_id
      )}, ${connection.escape(event_schedule_id)});`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/event", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let event_name = req.body.event_name;
  let location = req.body.location;
  let latitude = req.body.latitude;
  let longitude = req.body.longitude;
  let date = req.body.date;
  let start_date_time = req.body.start_date_time;
  let end_date_time = req.body.end_date_time;
  let description = req.body.description;
  let timezone = req.body.timezone;
  let is_recurring = req.body.is_recurring;
  let host_id = req.body.host_id;
  let picture_key = req.body.picture_key;
  let search_field = req.body.search_field;

  //Taking care of tagList and dayList
  let tagList = req.body.tagList;
  let dayList = req.body.dayList;
  let tagInsert = "";
  let dayInsert = "";
  if (tagList.length > 0) {
    tagInsert = "INSERT INTO event_tags (tag_id, event_id)";
    for (let i = 0; i < tagList.length; i++) {
      tagInsert += " SELECT " + tagList[i] + ", @initial_event_id";
      if (i != tagList.length - 1) {
        tagInsert += " UNION ALL";
      } else {
        tagInsert += ";";
      }
    }
  }
  if (dayList.length > 0) {
    dayInsert = "INSERT INTO event_days_of_week (event_id, day_of_week_id)";
    for (let i = 0; i < dayList.length; i++) {
      dayInsert += " SELECT @initial_event_id, " + dayList[i];
      if (i != dayList.length - 1) {
        dayInsert += " UNION ALL";
      } else {
        dayInsert += ";";
      }
    }
  }

  await connection
    .query(
      `BEGIN;
    INSERT INTO events (event_name, location, latitude, longitude, description, timezone, is_recurring, host_id, picture_key, search_field)
      VALUES(${connection.escape(event_name)}, ${connection.escape(
        location
      )}, ${connection.escape(latitude)}, 
            ${connection.escape(longitude)}, ${connection.escape(
        description
      )}, ${connection.escape(timezone)}, 
            ${connection.escape(is_recurring)}, ${connection.escape(
        host_id
      )}, ${connection.escape(picture_key)}, ${connection.escape(
        search_field
      )});
    SELECT LAST_INSERT_ID() INTO @initial_event_id;
    INSERT INTO event_schedule (event_id, date, start_date_time, end_date_time, status_id) VALUES (@initial_event_id, ${connection.escape(
      date
    )}, ${connection.escape(start_date_time)}, ${connection.escape(
        end_date_time
      )}, 1);
    ` +
        tagInsert +
        `
    ` +
        dayInsert +
        `
    COMMIT;`
    )
    .then(([rows]) => {
      res.json({ data: rows, success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/event-update", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let event_id = req.body.event_id;
  let event_name = req.body.event_name;
  let location = req.body.location;
  let latitude = req.body.latitude;
  let longitude = req.body.longitude;
  let date = req.body.date;
  let start_date_time = req.body.start_date_time;
  let end_date_time = req.body.end_date_time;
  let description = req.body.description;
  let timezone = req.body.timezone;
  let is_recurring = req.body.is_recurring;
  let host_id = req.body.host_id;
  let picture_key = req.body.picture_key;
  let search_field = req.body.search_field;

  //Taking care of tagList and dayList
  let tagList = req.body.tagList;
  let dayList = req.body.dayList;
  let tagInsert = "";
  let dayInsert = "";
  if (tagList.length > 0) {
    tagInsert = "INSERT INTO event_tags (tag_id, event_id)";
    for (let i = 0; i < tagList.length; i++) {
      tagInsert += " SELECT " + tagList[i] + ", " + event_id;
      if (i != tagList.length - 1) {
        tagInsert += " UNION ALL";
      } else {
        tagInsert += ";";
      }
    }
  }
  if (dayList.length > 0) {
    dayInsert = "INSERT INTO event_days_of_week (event_id, day_of_week_id)";
    for (let i = 0; i < dayList.length; i++) {
      dayInsert += " SELECT " + event_id + ", " + dayList[i];
      if (i != dayList.length - 1) {
        dayInsert += " UNION ALL";
      } else {
        dayInsert += ";";
      }
    }
  }

  await connection
    .query(
      `BEGIN;
    DELETE FROM event_days_of_week where event_id=${connection.escape(
      event_id
    )};
    DELETE FROM event_tags where event_id=${connection.escape(event_id)};
    DELETE FROM event_schedule where event_id=${connection.escape(
      event_id
    )} AND (status_id=1 OR status_id=2);
    UPDATE events SET 
    event_name=${connection.escape(event_name)}, location=${connection.escape(
        location
      )}, latitude=${connection.escape(latitude)}, 
    longitude=${connection.escape(longitude)}, description=${connection.escape(
        description
      )}, timezone=${connection.escape(timezone)}, 
    is_recurring=${connection.escape(
      is_recurring
    )}, host_id=${connection.escape(host_id)}, picture_key=${connection.escape(
        picture_key
      )}, search_field=${connection.escape(search_field)}
    WHERE id=${connection.escape(event_id)};
    INSERT INTO event_schedule (event_id, date, start_date_time, end_date_time, status_id) VALUES (${connection.escape(
      event_id
    )}, ${connection.escape(date)}, ${connection.escape(
        start_date_time
      )}, ${connection.escape(end_date_time)}, 1);
    ` +
        tagInsert +
        `
    ` +
        dayInsert +
        `
    COMMIT`
    )
    .then(([rows]) => {
      res.json({ data: rows, success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/user_notifications-seen", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let userId = req.body.id;

  await connection
    .query(
      `UPDATE user_notifications SET notification_status_id=2 
        WHERE user_id=${connection.escape(userId)} AND notification_status_id=1`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/business_notifications-seen", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let userId = req.body.id;

  await connection
    .query(
      `UPDATE business_notifications SET notification_status_id=2 
        WHERE business_id=${connection.escape(
          userId
        )} AND notification_status_id=1`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/businesses-update", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let business_id = req.body.business_id;
  let picture_key = req.body.picture_key;
  let business_type = req.body.business_type;
  let bio = req.body.bio;
  let website_url = req.body.website_url;

  await connection
    .query(
      `UPDATE businesses SET picture_key=${connection.escape(picture_key)}
    , business_type=${connection.escape(business_type)}
    , bio=${connection.escape(bio)} 
    , website_url=${connection.escape(website_url)} 
    WHERE id=${connection.escape(business_id)}
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/users-update", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let picture_key = req.body.picture_key;
  let name = req.body.name;
  let bio = req.body.bio;
  let blurhash = req.body.blurhash;
  if (req.body.picture_url) {
    //generate blurhash
    blurhash = await generateBlurhash(req.body.picture_url);
  }

  await connection
    .query(
      `UPDATE users SET picture_key=${connection.escape(picture_key)}
    , name=${connection.escape(name)}
    , bio=${connection.escape(bio)} 
    , blurhash=${connection.escape(blurhash)} 
    WHERE id=${connection.escape(user_id)}
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/friends-accept", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let friend_id = req.body.friend_id;

  await connection
    .query(
      `
      START TRANSACTION;
      UPDATE friends SET friends_status_id=2, accepted_at=CURRENT_TIMESTAMP WHERE friend_id=${connection.escape(
        friend_id
      )} AND user_id=${connection.escape(user_id)};  
      DELETE FROM user_notifications WHERE user_id=${connection.escape(
        friend_id
      )} AND sender_id=${connection.escape(user_id)};
      COMMIT;
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/users-update-business", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let email = req.body.email;
  let username = req.body.username;
  let user_type_id = req.body.user_type_id;
  let search_field = req.body.search_field;

  // let blurhash = req.body.blurhash;
  // if (req.body.picture_url) {
  //   //generate blurhash
  //   blurhash = await generateBlurhash(req.body.picture_url);
  // }

  await connection
    .query(
      `UPDATE businesses SET email=${connection.escape(email)}
    , username=${connection.escape(username)}
    , user_type_id=${connection.escape(user_type_id)}
    , search_field=${connection.escape(search_field)}
    WHERE id=${connection.escape(user_id)}
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/friends-request", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let user_id = req.body.user_id;
  let friend_id = req.body.friend_id;

  await connection
    .query(
      `
      START TRANSACTION;
      INSERT INTO friends (user_id, friend_id, friends_status_id) VALUES (${connection.escape(
        user_id
      )}, ${connection.escape(friend_id)}, 1);
      INSERT INTO user_notifications (user_id, sender_id, notification_type_id, notification_status_id) 
      VALUES (${connection.escape(friend_id)}, ${connection.escape(
        user_id
      )}, 1, 1);
      COMMIT;  
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/users", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let email = req.body.email;
  let birthday = req.body.birthday;
  let user_type_id = req.body.user_type_id;
  let picture_key = req.body.picture_key;
  let username = req.body.username;
  let search_field = req.body.search_field;
  await connection
    .query(
      `INSERT INTO users (email, user_type_id, picture_key, username, search_field, birthday) VALUES (${connection.escape(
        email
      )}, ${connection.escape(user_type_id)}, ${connection.escape(
        picture_key
      )}, ${connection.escape(username)}, ${connection.escape(
        search_field
      )}, STR_TO_DATE(${connection.escape(birthday)}, '%m/%d/%Y'))`
    )
    .then(([rows]) => {
      res.json({ success: true, data: rows });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/users-phone", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let email = req.body.email;
  let birthday = req.body.birthday;
  let phone_num = req.body.phone_num;
  let user_type_id = req.body.user_type_id;
  let picture_key = req.body.picture_key;
  let username = req.body.username;
  let search_field = req.body.search_field;
  await connection
    .query(
      `INSERT INTO users (email, user_type_id, picture_key, username, search_field, phone_num, birthday) VALUES (${connection.escape(
        email
      )}, ${connection.escape(user_type_id)}, ${connection.escape(
        picture_key
      )}, ${connection.escape(username)}, ${connection.escape(
        search_field
      )}, ${connection.escape(phone_num)}, STR_TO_DATE(${connection.escape(
        birthday
      )}, '%m/%d/%Y'))`
    )
    .then(([rows]) => {
      res.json({ success: true, data: rows });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/users-phone-begin-verify", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let phone_num = req.body.phone_num;

  const accountSid = "***REDACTED***";
  const serviceSid = "***REDACTED***"; // Replace with your actual service SID
  const channel = "sms";

  const twilioUrl = `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`;

  const authHeader = {
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`${accountSid}:${AUTH_TOKEN}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
  };

  const body = qs.stringify({
    To: phone_num,
    Channel: channel,
  });

  try {
    const response = await axios.post(twilioUrl, body, authHeader);
    res.status(200).json({ message: "Verification request sent successfully" });
  } catch (error) {
    console.error(error.response.data);
    res.status(500).json({ error: "Error sending verification request" });
  }
  connection.release();
});

app.post("/aventapi/users-phone-complete-verify", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let confirmation_code = req.body.confirmation_code;
  let phone_num = req.body.phone_num;

  const accountSid = "***REDACTED***";
  const serviceSid = "***REDACTED***"; // Replace with your actual service SID

  const twilioUrl = `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`;

  const authHeader = {
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`${accountSid}:${AUTH_TOKEN}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
  };

  const body = qs.stringify({
    To: phone_num,
    Code: confirmation_code,
  });

  try {
    const response = await axios.post(twilioUrl, body, authHeader);
    if (response.data.status == "approved") {
      res.status(200).json({ status: "approved" });
    } else {
      res.status(200).json({ status: "denied" });
    }
    // res.status(200).json({ message: 'Verification request sent successfully' });
  } catch (error) {
    console.error(error.response.data);
    res.status(500).json({ error: "Error sending verification request" });
  }
  connection.release();
});

app.post("/aventapi/users-email-begin-verify", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let email = req.body.email;

  const accountSid = "***REDACTED***";
  const serviceSid = "***REDACTED***"; // Replace with your actual service SID
  const channel = "email";

  const twilioUrl = `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`;

  const authHeader = {
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`${accountSid}:${AUTH_TOKEN}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
  };

  const body = qs.stringify({
    To: email,
    Channel: channel,
  });

  try {
    const response = await axios.post(twilioUrl, body, authHeader);
    res.status(200).json({ message: "Verification request sent successfully" });
  } catch (error) {
    console.error(error.response.data);
    res.status(500).json({ error: "Error sending verification request" });
  }
  connection.release();
});

app.post("/aventapi/users-email-complete-verify", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let confirmation_code = req.body.confirmation_code;
  let email = req.body.email;

  const accountSid = "***REDACTED***";
  const serviceSid = "***REDACTED***"; // Replace with your actual service SID

  const twilioUrl = `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`;

  const authHeader = {
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`${accountSid}:${AUTH_TOKEN}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
  };

  const body = qs.stringify({
    To: email,
    Code: confirmation_code,
  });

  try {
    const response = await axios.post(twilioUrl, body, authHeader);
    if (response.data.status == "approved") {
      res.status(200).json({ status: "approved" });
    } else {
      res.status(200).json({ status: "denied" });
    }
    // res.status(200).json({ message: 'Verification request sent successfully' });
  } catch (error) {
    console.error(error.response.data);
    res.status(500).json({ error: "Error sending verification request" });
  }
  connection.release();
});

app.get("/aventapi/users-apple-email", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  console.log(req);
  let identityToken = req.query.identityToken;
  try {
    const decodedToken = jwt.decode(identityToken, { complete: true });

    // Access decoded information, including email
    const userEmail = decodedToken?.payload?.email;
    if (userEmail) {
      res.status(200).json({ status: "approved", appleEmail: userEmail });
    } else {
      res.status(200).json({ status: "denied" });
    }
  } catch {
    res.status(200).json({ status: "denied" });
  }
  connection.release();
});

app.get("/aventapi/users-google-email", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  console.log(req);
  let token = req.query.token;
  try {
    const response = await fetch("https://www.googleapis.com/userinfo/v2/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const user = await response.json();
    console.log(user);
    if (user["email"]) {
      res.status(200).json({ status: "approved", googleEmail: user["email"] });
    } else {
      res.status(200).json({ status: "denied" });
    }
    // await AsyncStorage.setItem("@user", JSON.stringify(user));
    // setUserInfo(user);
  } catch (error) {
    res.status(200).json({ status: "denied" });
  }
  connection.release();
});

app.post("/aventapi/businesses", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let userInfo = req.body;
  await connection
    .query(
      `INSERT INTO businesses (email, username, user_type_id, address, latitude, longitude, phone_number, picture_key, accepted, search_field) VALUES (${connection.escape(
        userInfo.email
      )}, ${connection.escape(userInfo.username)}, ${connection.escape(
        userInfo.user_type_id
      )}, ${connection.escape(userInfo.address)}, ${connection.escape(
        userInfo.latitude
      )}, ${connection.escape(userInfo.longitude)}, ${connection.escape(
        userInfo.phone_num
      )}, ${connection.escape(userInfo.picture_key)}, ${connection.escape(
        userInfo.accepted
      )}, ${connection.escape(userInfo.search_field)})`
    )
    .then(([rows]) => {
      res.json({ success: true, data: rows });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/businesses-transfer", async function (req, res) {
  const connection = await pool.getConnection();
  // Add your code here
  let userInfo = req.body;
  await connection
    .query(
      `UPDATE businesses SET
       email=${connection.escape(userInfo.email)}, 
       username=${connection.escape(userInfo.username)}, 
       user_type_id=${connection.escape(userInfo.user_type_id)}, 
       phone_number=${connection.escape(userInfo.phone_num)}, 
       accepted=${connection.escape(userInfo.accepted)}, 
       search_field=${connection.escape(userInfo.search_field)}
       WHERE id=${connection.escape(userInfo.id)}`
    )
    .then(([rows]) => {
      res.json({ success: true, data: rows });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.post("/aventapi/removePlanById", async function (req, res) {
  const connection = await pool.getConnection();
  let userId = req.body.id;
  await connection
    .query(`DELETE FROM plans WHERE id=${connection.escape(userId)}`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

// app.post("/aventapi/*", function (req, res) {
//   // Add your code here
//   res.json({ success: "post call succeed!", url: req.url, body: req.body });
// });

/****************************
 * Example put method *
 ****************************/

app.put("/aventapi", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

app.put("/aventapi/*", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

/****************************
 * Example delete method *
 ****************************/

app.delete("/aventapi", function (req, res) {
  // Add your code here
  res.json({ success: "delete call succeed!", url: req.url });
});

app.delete("/aventapi/friends", async function (req, res) {
  const connection = await pool.getConnection();
  let friendsId = req.body.id;
  await connection
    .query(`DELETE FROM friends WHERE id=${connection.escape(friendsId)}`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete(
  "/aventapi/friends-user_id-friend_id-notification_id",
  async function (req, res) {
    const connection = await pool.getConnection();
    let friendId = req.body.friend_id;
    let userId = req.body.user_id;
    let notification_id = req.body.notification_id;

    await connection
      .query(
        `
      START TRANSACTION;
      DELETE FROM friends WHERE user_id=${connection.escape(
        userId
      )} AND friend_id=${connection.escape(friendId)};
      DELETE FROM user_notifications WHERE id=${connection.escape(
        notification_id
      )};    
      COMMIT;
      `
      )
      .then(([rows]) => {
        res.json({ success: true });
      })
      .catch((error) => {
        res.json({ success: false });
        throw error;
      });
    connection.release();
  }
);

app.delete("/aventapi/friends-cancelRequest", async function (req, res) {
  const connection = await pool.getConnection();
  let sender_id = req.body.sender_id;
  let friend_id = req.body.friend_id;
  await connection
    .query(
      `
      START TRANSACTION;
      DELETE FROM friends WHERE user_id=${connection.escape(
        sender_id
      )} AND friend_id=${connection.escape(friend_id)};
      DELETE FROM user_notifications WHERE user_id=${connection.escape(
        friend_id
      )} AND sender_id=${connection.escape(sender_id)};
      COMMIT;
    `
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/followings", async function (req, res) {
  const connection = await pool.getConnection();
  let followingsId = req.body.followingsId;
  await connection
    .query(`DELETE FROM followings WHERE id=${connection.escape(followingsId)}`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/user_notifications", async function (req, res) {
  const connection = await pool.getConnection();
  let notification_id = req.body.notification_id;
  await connection
    .query(
      `DELETE FROM user_notifications WHERE id=${connection.escape(
        notification_id
      )}`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete(
  "/aventapi/user_notifications-user_id-sender_id",
  async function (req, res) {
    const connection = await pool.getConnection();
    let user_id = req.body.user_id;
    let sender_id = req.body.sender_id;
    await connection
      .query(
        `DELETE FROM user_notifications WHERE user_id=${connection.escape(
          user_id
        )} AND sender_id=${connection.escape(sender_id)}`
      )
      .then(([rows]) => {
        res.json({ success: true });
      })
      .catch((error) => {
        res.json({ success: false });
        throw error;
      });
    connection.release();
  }
);

app.delete("/aventapi/cancelled_events", async function (req, res) {
  const connection = await pool.getConnection();
  let event_id = req.body.event_id;
  let date = req.body.date;
  await connection
    .query(
      `DELETE FROM cancelled_events WHERE event_id=${connection.escape(
        event_id
      )} AND date=${connection.escape(date)}`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/event_schedule", async function (req, res) {
  const connection = await pool.getConnection();
  let event_schedule_id = req.body.event_schedule_id;
  await connection
    .query(
      `DELETE FROM event_schedule WHERE id=${connection.escape(
        event_schedule_id
      )}`
    )
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/events", async function (req, res) {
  const connection = await pool.getConnection();
  let event_id = req.body.event_id;
  await connection
    .query(`DELETE FROM events WHERE id=${connection.escape(event_id)}`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/user", async function (req, res) {
  const connection = await pool.getConnection();
  let email = req.body.email;
  await connection
    .query(`DELETE FROM users WHERE email=${connection.escape(email)};`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/user-id", async function (req, res) {
  const connection = await pool.getConnection();
  let id = req.body.id;
  await connection
    .query(`DELETE FROM users WHERE id=${connection.escape(id)};`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

app.delete("/aventapi/business", async function (req, res) {
  const connection = await pool.getConnection();
  let email = req.body.email;
  await connection
    .query(`DELETE FROM businesses WHERE email=${connection.escape(email)};`)
    .then(([rows]) => {
      res.json({ success: true });
    })
    .catch((error) => {
      res.json({ success: false });
      throw error;
    });
  connection.release();
});

// app.delete("/aventapi/*", function (req, res) {
//   // Add your code here
//   res.json({ success: "delete call succeed!", url: req.url });
// });

app.listen(3000, function () {
  console.log("App started");
});

const generateBlurhash = async (imageURL) => {
  console.log("HERE");
  console.log(imageURL);
  const response = await axios.get(imageURL, {
    responseType: "arraybuffer",
  });

  const arrBuffer = await response.data;
  const buffer = Buffer.from(imageURL);

  const image = await sharp(buffer)
    .resize(32, 32, { fit: "inside" })
    .raw()
    .ensureAlpha()
    .toBuffer({
      resolveWithObject: true,
    });

  const hash = blurhash.encode(
    new Uint8ClampedArray(image.data),
    image.info.width,
    image.info.height,
    4,
    4
  );

  return hash;
};

// Export the app object. When executing the application local this does nothing. However,
// to port it to AWS Lambda we will create a wrapper around that will load the app from
// this file
module.exports = app;