const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 5000;
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

// Middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.iqmxrdj.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect(); //Not for vercel
    // ---------------------------------------------------
    // Send query data to DB --------
    const queryCollection = client.db("quaryHub").collection("queries");
    //Send Recommendation data to DB---------
    const recommendationCollection = client
      .db("quaryHub")
      .collection("recommendations");
    //queryCollection Post---
    app.post("/queries", async (req, res) => {
      const { queryData, email, userName, userImage, recommendationCount } =
        req.body;
      const newQuery = {
        queryData,
        email,
        userName,
        userImage,
        recommendationCount,
        createdAt: new Date()
      };
      const result = await queryCollection.insertOne(newQuery);
      res.send(result);
    });
    //recommendationCollection Post---
    app.post("/recommendations", async (req, res) => {
      const recommendation = req.body;
      console.log(recommendation);
      const result = await recommendationCollection.insertOne(recommendation);
      const queryId = recommendation.queryId;
      await queryCollection.updateOne(
        { _id: new ObjectId(queryId) },
        { $inc: { recommendationCount: 1 } }
      );
      res.send({ success: true, insertedId: result.insertedId });
    });

    app.get("/recommendations", async (req, res) => {
      const result = await recommendationCollection.find().toArray();
      res.send(result);
    });
    app.get("/recommendations/recommender", async (req, res) => {
      const recommender = req.query.recommender;
      const query = { recommender: recommender };
      const result = await recommendationCollection.find(query).toArray();
      res.send(result);
    });
    // ----------------------
    app.get("/recommendations/query/:id", async (req, res) => {
      const queryId = req.params.id;
      const result = await recommendationCollection.find({ queryId }).toArray();
      res.send(result);
    });
    // Recommendations for me----
    app.get("/recommendations/forme", async (req, res) => {
      const userEmail = req.query.email;
      const query = {
        queryCreator: userEmail,
        recommender: { $ne: userEmail },
      };
      const result = await recommendationCollection.find(query).toArray();
      res.send(result);
    });

    // ------------------------
    // Delete Recommendation Count -------
    app.delete("/recommendations/:id", async (req, res) => {
      const id = req.params.id;

      try {
        const recommendation = await recommendationCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!recommendation) return res.status(404).send({ success: false });

        await recommendationCollection.deleteOne({ _id: new ObjectId(id) });
        await queryCollection.updateOne(
          { _id: new ObjectId(recommendation.queryId) },
          { $inc: { recommendationCount: -1 } }
        );

        res.send({ success: true });
      } catch (err) {
        res.status(500).send({ success: false, error: err.message });
      }
    });
    // Get data from db ----------
    app.get("/queries", async(req, res)=>{
      const result = await queryCollection.find()
      .sort({createdAt:-1})
      .limit(6)
      .toArray();
      res.send(result)
    })
    app.get("/queries/email", async (req, res) => {
      const email = req.query.email;
      const query = { email: email };
      const result = await queryCollection.find(query).sort({ createdAt: -1 }).toArray();
      res.send(result);
    });
    app.get("/queries/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await queryCollection.findOne(query);
      res.send(result);
    });
    
    // ------------------------------------------------------------------
    // Update data
    app.put("/queries/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedQuery = req.body;
      const updateDoc = {
        $set: updatedQuery,
      };
      const result = await queryCollection.updateOne(
        filter,
        updateDoc,
        options
      );
      res.send(result);
    });
    // Delete My query data -----
    app.delete("/queries/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await queryCollection.deleteOne(query);
      res.send(result);
    });
    app.delete("/recommendations/:id", async (req, res) => {
      const { id } = req.params;
      const result = await recommendationCollection.deleteOne({
        _id: new ObjectId(id),
      });
      res.send(result);
    });

    // ----------------------------------------------------
    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 }); //Not for vercel
    // console.log(
    //   "Pinged your deployment. You successfully connected to MongoDB!"
    // ); // Not for vercel
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

// ------------------------
app.get("/", (req, res) => {
  res.send("Query server is working.");
});

// app.listen(port, () => {
//   console.log(`Query server is running on port ${port}`);
// }); //Not for vercel
module.exports = app;