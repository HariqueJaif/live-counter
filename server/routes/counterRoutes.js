const express = require("express");
const Counter = require("../models/Counter");

const router = express.Router();

/*
  GET /api/counter

  Returns:
  - total count
  - total visitors
  - visitor-wise history
*/
router.get("/", async (req, res) => {
  try {
    const visitors = await Counter.find()
      .sort({ updatedAt: -1 })
      .select("visitorId count clickHistory createdAt updatedAt");

    const totalCount = visitors.reduce(
      (sum, visitor) => sum + visitor.count,
      0
    );

    res.status(200).json({
      totalCount,
      totalVisitors: visitors.length,
      visitors,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load counter data",
      error: error.message,
    });
  }
});

/*
  POST /api/counter/increment

  Body:
  {
    "visitorId": "visitor-abc123"
  }
*/
router.post("/increment", async (req, res) => {
  try {
    const { visitorId } = req.body;

    if (!visitorId || typeof visitorId !== "string") {
      return res.status(400).json({
        message: "A valid visitorId is required",
      });
    }

    const visitor = await Counter.findOneAndUpdate(
      {
        visitorId: visitorId.trim(),
      },
      {
        $inc: {
          count: 1,
        },
        $push: {
          clickHistory: {
            clickedAt: new Date(),
          },
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    const totalResult = await Counter.aggregate([
      {
        $group: {
          _id: null,
          totalCount: {
            $sum: "$count",
          },
        },
      },
    ]);

    const totalCount =
      totalResult.length > 0 ? totalResult[0].totalCount : 0;

    res.status(200).json({
      message: "Counter increased successfully",
      totalCount,
      visitor: {
        visitorId: visitor.visitorId,
        count: visitor.count,
        updatedAt: visitor.updatedAt,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to increase counter",
      error: error.message,
    });
  }
});

module.exports = router;