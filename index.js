/************************************
 * Zoho Books → monday.com Sync
 * Single-file Node.js App
 ************************************/

const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

/************************************
 * CONFIGURATION (CHANGE THESE)
 ************************************/

// monday.com
const MONDAY_API_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJ0aWQiOjYwNjE4NjczMywiYWFpIjoxMSwidWlkIjo5NzY1NjE4MiwiaWFkIjoiMjAyNi0wMS0xMlQxMDowODozNi4wMDBaIiwicGVyIjoibWU6d3JpdGUiLCJhY3RpZCI6MTQyNzQyMDUsInJnbiI6InVzZTEifQ.CrAkmKn9Q9cmc2b3aFl8MqHDIYRDL90EgfZ3UHriHGs";
const MONDAY_BOARD_ID = 18396157967;          // number
const MONDAY_GROUP_ID = "topics";           // string

// Zoho Webhook Security
const ZOHO_SECRET = "a9F3kL82xQpZ7mD0WJYtV6sR";

// Server
const PORT = 3000;

/************************************
 * MONDAY API CLIENT
 ************************************/
const mondayClient = axios.create({
  baseURL: "https://api.monday.com/v2",
  headers: {
    Authorization: MONDAY_API_TOKEN,
    "Content-Type": "application/json"
  }
});

/************************************
 * ZOHO WEBHOOK ENDPOINT
 ************************************/
app.post("/webhooks/zoho-books", async (req, res) => {
  try {
    // 1️⃣ Validate webhook secret
    if (req.headers["x-zoho-secret"] !== ZOHO_SECRET) {
      console.error("Invalid Zoho secret");
      return res.status(401).send("Unauthorized");
    }

    // 2️⃣ Read payload
    const {
      event,
      project_id,
      project_name,
      customer_name,
      start_date,
      end_date
    } = req.body;

    // 3️⃣ Process only project creation
    if (event !== "project_created") {
      return res.status(200).send("Event ignored");
    }

    console.log("Zoho Project Received:", project_name);

    // 4️⃣ Create item in monday
    const itemId = await createMondayItem({
      project_name,
      customer_name,
      start_date,
      end_date,
      project_id
    });

    console.log("monday Item Created:", itemId);

    // 5️⃣ Respond quickly (important for Zoho)
    res.status(200).send("Success");
  } catch (error) {
    console.error("Webhook Error:", error.response?.data || error.message);
    res.status(500).send("Internal Server Error");
  }
});

/************************************
 * CREATE ITEM IN MONDAY
 ************************************/
async function createMondayItem(data) {
  const mutation = `
    mutation ($itemName: String!, $columnValues: JSON!) {
      create_item(
        board_id: ${MONDAY_BOARD_ID},
        group_id: "${MONDAY_GROUP_ID}",
        item_name: $itemName,
        column_values: $columnValues
      ) {
        id
      }
    }
  `;

  /**
   * ⚠️ IMPORTANT
   * Replace column IDs below with YOUR board column IDs
   */
  const columnValues = {
    text: data.customer_name || "",
    date: data.start_date || null,
    date4: data.end_date || null
    // example:
    // zoho_project_id: data.project_id
  };

  const response = await mondayClient.post("", {
    query: mutation,
    variables: {
      itemName: data.project_name,
      columnValues: JSON.stringify(columnValues)
    }
  });

  return response.data.data.create_item.id;
}

/************************************
 * START SERVER
 ************************************/
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
