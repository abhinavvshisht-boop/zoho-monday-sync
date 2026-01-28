const axios = require("axios");

/************************************
 * CONFIGURATION
 ************************************/
const MONDAY_API_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJ0aWQiOjYwNjE4NjczMywiYWFpIjoxMSwidWlkIjo5NzY1NjE4MiwiaWFkIjoiMjAyNi0wMS0xMlQxMDowODozNi4wMDBaIiwicGVyIjoibWU6d3JpdGUiLCJhY3RpZCI6MTQyNzQyMDUsInJnbiI6InVzZTEifQ.CrAkmKn9Q9cmc2b3aFl8MqHDIYRDL90EgfZ3UHriHGs";
const MONDAY_BOARD_ID = 18396157967;
const MONDAY_GROUP_ID = topics;
const ZOHO_SECRET = a9F3kL82xQpZ7mD0WJYtV6sR;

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
 * VERCEL SERVERLESS FUNCTION
 ************************************/
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  try {
    // Validate Zoho secret
    if (req.headers["x-zoho-secret"] !== ZOHO_SECRET) {
      return res.status(401).send("Unauthorized");
    }

    const {
      event,
      project_name,
      customer_name,
      start_date,
      end_date
    } = req.body;

    if (event !== "project_created") {
      return res.status(200).send("Ignored");
    }

    await createMondayItem({
      project_name,
      customer_name,
      start_date,
      end_date
    });

    return res.status(200).send("Success");
  } catch (error) {
    console.error(error.response?.data || error.message);
    return res.status(500).send("Error");
  }
};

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

  const columnValues = {
    text: data.customer_name || "",
    date: data.start_date || null,
    date4: data.end_date || null
  };

  await mondayClient.post("", {
    query: mutation,
    variables: {
      itemName: data.project_name,
      columnValues: JSON.stringify(columnValues)
    }
  });
}
