/*
Copyright 2017 - 2017 Amazon.com, Inc. or its affiliates. All Rights Reserved.
Licensed under the Apache License, Version 2.0 (the "License"). You may not use this file except in compliance with the License. A copy of the License is located at
    http://aws.amazon.com/apache2.0/
or in the "license" file accompanying this file. This file is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and limitations under the License.
*/

const express = require("express");
const bodyParser = require("body-parser");
const awsServerlessExpressMiddleware = require("aws-serverless-express/middleware");
const { Expo } = require("expo-server-sdk");
const fetch = require("node-fetch");

let expo = new Expo();

// declare a new express app
const app = express();
const GRAPHQL_ENDPOINT = process.env.API_BUZZZ_GRAPHQLAPIENDPOINTOUTPUT;
const GRAPHQL_API_KEY = process.env.API_BUZZZ_GRAPHQLAPIKEYOUTPUT;
const AWS_REGION = process.env.AWS_REGION || "us-east-1";
const aventapiUrl = process.env.AVENT_API; // Replace with your aventapi URL

app.use(bodyParser.json());
app.use(awsServerlessExpressMiddleware.eventContext());

// Enable CORS for all methods
app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "*");
  next();
});

/**********************
 * Example get method *
 **********************/

app.get("/notifications", function (req, res) {
  // Add your code here
  res.json({ success: "get call succeed!", url: req.url });
});

app.get("/notifications/*", function (req, res) {
  // Add your code here
  res.json({ success: "get call succeed!", url: req.url });
});

/****************************
 * Example post method *
 ****************************/

app.post("/notifications", async function (req, res) {
  if (req.body.type == "TEST") {
    await sendPushNotifications(
      req.body.pushTokens,
      req.body.data,
      "This is a test notification",
      "Test",
      "TEST"
    );
  } else if (req.body.type == "FriendRequest") {
    await sendPushNotifications(
      req.body.pushTokens,
      req.body.data,
      "",
      "New Friend Request",
      "FriendRequest"
    );
  } else if (req.body.type == "AcceptRequest") {
    await sendPushNotifications(
      req.body.pushTokens,
      req.body.data,
      "",
      "New Friend!",
      "AcceptRequest"
    );
  } else if (req.body.type == "CheckIn") {
    await sendCheckInNotifications(
      req.body.data.id,
      req.body.data.username,
      req.body.data.event_name
    );
  } else if (req.body.type == "NewFollower") {
    await sendPushNotifications(
      req.body.pushTokens,
      req.body.data,
      "",
      "New Follower!",
      "NewFollower"
    );
  } else if (req.body.type == "CancelEvent") {
    await notifyBusinessFollowers(
      req.body.data.id,
      req.body.data.username,
      req.body.data.event_name,
      req.body.data.date,
      "cancelled",
      "CancelEvent",
      "Event Cancelled"
    );
  } else if (req.body.type == "UncancelEvent") {
    await notifyBusinessFollowers(
      req.body.data.id,
      req.body.data.username,
      req.body.data.event_name,
      req.body.data.date,
      "uncancelled",
      "UncancelEvent",
      "Event Uncancelled!"
    );
  } else if (req.body.type == "UpdateEvent") {
    await notifyBusinessFollowers(
      req.body.data.id,
      req.body.data.username,
      req.body.data.event_name,
      req.body.data.date,
      "updated",
      "UpdateEvent",
      "Event Updated"
    );
  } else if (req.body.type == "CreateEvent") {
    await notifyBusinessFollowers(
      req.body.data.id,
      req.body.data.username,
      req.body.data.event_name,
      req.body.data.date,
      "created",
      "CreateEvent",
      "New Event",
      req.body.data.event_type
    );
  }

  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

app.post("/notifications/*", function (req, res) {
  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

/****************************
 * Example put method *
 ****************************/

app.put("/notifications", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

app.put("/notifications/*", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

/****************************
 * Example delete method *
 ****************************/

app.delete("/notifications", function (req, res) {
  // Add your code here
  res.json({ success: "delete call succeed!", url: req.url });
});

app.delete("/notifications/*", function (req, res) {
  // Add your code here
  res.json({ success: "delete call succeed!", url: req.url });
});

app.listen(3000, function () {
  console.log("App started");
});

const sendCheckInNotifications = async (userId, username, eventname) => {
  /** @type {import('node-fetch').RequestInit} */
  const queryParams = new URLSearchParams({ id: userId }); // Add your query parameters here

  const url = `${aventapiUrl}/friend_notification_tokens-userId?${queryParams.toString()}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    // Handle the response
    let pushTokens = [];
    let notifBody = username + " has checked in at " + eventname;
    let pushData = {};

    for (let item of data.data) {
      pushTokens.push(item.token);

      pushData[item.token] = {
        username: username,
        id: userId,
        type: "CheckIn",
      };
    }

    await sendPushNotifications(
      pushTokens,
      pushData,
      notifBody,
      "New Check In!",
      "CheckIn"
    );
  } catch (error) {
    console.error("Error calling aventapi route:", error);
  }
};

const notifyBusinessFollowers = async (
  userId,
  username,
  eventname,
  date,
  action,
  type,
  notifTitle,
  eventType = null
) => {
  /** @type {import('node-fetch').RequestInit} */
  const queryParams = new URLSearchParams({ id: userId }); // Add your query parameters here

  const url = `${aventapiUrl}/followers_notification_tokens-userId?${queryParams.toString()}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    // Handle the response
    let pushTokens = [];

    let notifBody =
      username + " has " + action + " " + eventname + " on " + date;

    if (type == "UpdateEvent") {
      notifBody = username + " has " + action + " " + eventname;
    } else if (type == "CreateEvent") {
      notifBody =
        username +
        " has " +
        action +
        " a new " +
        eventType +
        " event: " +
        eventname;
    }

    let pushData = {};

    for (let item of data.data) {
      pushTokens.push(item.token);

      pushData[item.token] = {
        username: username,
        id: userId,
        type: type,
      };
    }

    await sendPushNotifications(
      pushTokens,
      pushData,
      notifBody,
      notifTitle,
      "CancelEvent"
    );
  } catch (error) {
    console.error("Error calling aventapi route:", error);
  }
};

const sendPushNotifications = async (
  somePushTokens,
  data,
  body,
  title,
  type
) => {
  // Create the messages that you want to send to clients
  let messages = [];
  for (let pushToken of somePushTokens) {
    // Each push token looks like ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]

    // Check that all your push tokens appear to be valid Expo push tokens
    if (!Expo.isExpoPushToken(pushToken)) {
      console.log(`Push token ${pushToken} is not a valid Expo push token`);
      continue;
    }

    let notifBody = body;

    if (type == "FriendRequest") {
      notifBody = data[pushToken].username + " wants to be your friend";
    } else if (type == "AcceptRequest") {
      notifBody =
        data[pushToken].username + " has accepted your friend request!";
    } else if (type == "NewFollower") {
      notifBody = data[pushToken].username + " has started following you!";
    }

    // Construct a message (see https://docs.expo.io/push-notifications/sending-notifications/)
    messages.push({
      to: pushToken,
      sound: "default",
      title: title,
      body: notifBody,
      data: data[pushToken],
      priority: "high",
    });
  }

  // The Expo push notification service accepts batches of notifications so
  // that you don't need to send 1000 requests to send 1000 notifications. We
  // recommend you batch your notifications to reduce the number of requests
  // and to compress them (notifications with similar content will get
  // compressed).

  let chunks = expo.chunkPushNotifications(messages);

  let tickets = [];
  // Send the chunks to the Expo push notification service. There are
  // different strategies you could use. A simple one is to send one chunk at a
  // time, which nicely spreads the load out over time:

  for (let chunk of chunks) {
    try {
      console.log(chunk);
      let ticketChunk = await expo.sendPushNotificationsAsync(chunk);

      tickets.push(...ticketChunk);
      // NOTE: If a ticket contains an error code in ticket.details.error, you
      // must handle it appropriately. The error codes are listed in the Expo
      // documentation:
      // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
    } catch (error) {
      console.log(error);
    }
  }

  // Later, after the Expo push notification service has delivered the
  // notifications to Apple or Google (usually quickly, but allow the the service
  // up to 30 minutes when under load), a "receipt" for each notification is
  // created. The receipts will be available for at least a day; stale receipts
  // are deleted.
  //
  // The ID of each receipt is sent back in the response "ticket" for each
  // notification. In summary, sending a notification produces a ticket, which
  // contains a receipt ID you later use to get the receipt.
  //
  // The receipts may contain error codes to which you must respond. In
  // particular, Apple or Google may block apps that continue to send
  // notifications to devices that have blocked notifications or have uninstalled
  // your app. Expo does not control this policy and sends back the feedback from
  // Apple and Google so you can handle it appropriately.
  let receiptIds = [];
  for (let ticket of tickets) {
    // NOTE: Not all tickets have IDs; for example, tickets for notifications
    // that could not be enqueued will have error information and no receipt ID.
    if (ticket.id) {
      receiptIds.push(ticket.id);
    }
  }

  let receiptIdChunks = expo.chunkPushNotificationReceiptIds(receiptIds);

  // Like sending notifications, there are different strategies you could use
  // to retrieve batches of receipts from the Expo service.
  for (let chunk of receiptIdChunks) {
    try {
      let receipts = await expo.getPushNotificationReceiptsAsync(chunk);

      // The receipts specify whether Apple or Google successfully received the
      // notification and information about an error, if one occurred.
      for (let receiptId in receipts) {
        let { status, message, details } = receipts[receiptId];
        if (status === "ok") {
          continue;
        } else if (status === "error") {
          console.log(`There was an error sending a notification: ${message}`);
          if (details && details.error) {
            // The error codes are listed in the Expo documentation:
            // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
            // You must handle the errors appropriately.
            console.log(`The error code is ${details.error}`);
            if (details.error == "DeviceNotRegistered") {
              console.log(details);
            }
          }
        }
      }
    } catch (error) {
      console.log(error);
    }
  }
};

const runQuery = async (query, variables) => {
  /** @type {import('node-fetch').RequestInit} */
  const options = {
    method: "POST",
    headers: {
      "x-api-key": GRAPHQL_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  };

  const request = new Request(GRAPHQL_ENDPOINT, options);

  let statusCode = 200;
  let body;
  let response;

  try {
    response = await fetch(request);
    body = await response.json();
    if (body.errors) {
      console.log(body.errors);
      return false;
    }
    return true;
  } catch (error) {
    console.log(error);
    return false;
  }
};

// Export the app object. When executing the application local this does nothing. However,
// to port it to AWS Lambda we will create a wrapper around that will load the app from
// this file
module.exports = app;
