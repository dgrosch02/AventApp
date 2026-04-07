/*
Copyright 2017 - 2017 Amazon.com, Inc. or its affiliates. All Rights Reserved.
Licensed under the Apache License, Version 2.0 (the "License"). You may not use this file except in compliance with the License. A copy of the License is located at
    http://aws.amazon.com/apache2.0/
or in the "license" file accompanying this file. This file is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and limitations under the License.
*/

/* Amplify Params - DO NOT EDIT
	ENV
	REGION
	STORAGE_BUZZZ4FE20CF2_BUCKETNAME
Amplify Params - DO NOT EDIT */

const express = require("express");
const bodyParser = require("body-parser");
const awsServerlessExpressMiddleware = require("aws-serverless-express/middleware");

const { S3 } = require("@aws-sdk/client-s3");

const sharp = require("sharp");

// declare a new express app
const app = express();
const s3Client = new S3();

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

app.get("/imageResizeApi", async function (req, res) {
  try {
    let picture_key = req.query.picture_key;
    let width = parseInt(req.query.width);
    let height = parseInt(req.query.height);

    let normalPictureKey = "public/" + picture_key;
    let resizedPictureKey =
      "public/" + width + "x" + height + "/" + picture_key;

    let normalInput = {
      // GetObjectRequest
      Bucket: process.env.STORAGE_BUZZZ4FE20CF2_BUCKETNAME, // required
      Key: normalPictureKey, // required
    };

    let normalImage = await s3Client.getObject(normalInput);

    const image = await normalImage.Body.transformToByteArray();
    const outputBuffer = await sharp(image).resize(width, height).toBuffer();

    // Convert the resized image to base64
    const base64Image = outputBuffer.toString("base64");

    // Store the processed image data in S3 cache
    await s3Client.putObject({
      Bucket: process.env.STORAGE_BUZZZ4FE20CF2_BUCKETNAME,
      Key: resizedPictureKey,
      Body: Buffer.from(base64Image, "base64"),
    });

    // Prepare the response with appropriate headers
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Access-Control-Allow-Origin", "*"); // Adjust CORS policy as needed
    res.status(200).send(base64Image);
  } catch (e) {
    console.log(e);
    res.status(200).send("");
  }
});

app.get("/imageResizeApi/*", function (req, res) {
  console.log("I AM HERE");
  // Add your code here
  res.json({ success: "get call succeed!", url: req.url });
});

/****************************
 * Example post method *
 ****************************/

app.post("/imageResizeApi", function (req, res) {
  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

app.post("/imageResizeApi/*", function (req, res) {
  // Add your code here
  res.json({ success: "post call succeed!", url: req.url, body: req.body });
});

/****************************
 * Example put method *
 ****************************/

app.put("/imageResizeApi", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

app.put("/imageResizeApi/*", function (req, res) {
  // Add your code here
  res.json({ success: "put call succeed!", url: req.url, body: req.body });
});

/****************************
 * Example delete method *
 ****************************/

app.delete("/imageResizeApi", function (req, res) {
  // Add your code here
  res.json({ success: "delete call succeed!", url: req.url });
});

app.delete("/imageResizeApi/*", function (req, res) {
  // Add your code here
  res.json({ success: "delete call succeed!", url: req.url });
});

app.listen(3000, function () {
  console.log("App started");
});

// Export the app object. When executing the application local this does nothing. However,
// to port it to AWS Lambda we will create a wrapper around that will load the app from
// this file
module.exports = app;
