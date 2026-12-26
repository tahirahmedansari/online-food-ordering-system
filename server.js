
require("dotenv").config();
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");
const db = require("./database/db");

const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");

const app = express();
const PORT = process.env.PORT || 3000;
const DELIVERY_FEE = Number(process.env.DELIVERY_FEE || 150);

// ================= SWAGGER CONFIGURATION =================

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Forkly - Online Food Ordering System API",
      version: "1.0.0",
      description: "Complete REST API documentation for Forkly Food Ordering System."
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Local Development Server"
      }
    ],
    components: {
      securitySchemes: {
        sessionAuth: {
          type: "apiKey",
          in: "cookie",
          name: "connect.sid"
        }
      },
      schemas: {
        Signup: {
          type: "object",
          required: ["full_name", "email", "password", "phone", "address"],
          properties: {
            full_name: { type: "string", example: "Ali Ahmed" },
            email: { type: "string", example: "ali@example.com" },
            password: { type: "string", example: "Password123" },
            phone: { type: "string", example: "03001234567" },
            address: { type: "string", example: "Islamabad" }
          }
        },
        Login: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", example: "ali@example.com" },
            password: { type: "string", example: "Password123" }
          }
        },
        CartItem: {
          type: "object",
          required: ["item_id"],
          properties: {
            item_id: { type: "integer", example: 1 },
            quantity: { type: "integer", example: 2 }
          }
        },
        Order: {
          type: "object",
          properties: {
            delivery_address: {
              type: "string",
              example: "Islamabad, Pakistan"
            }
          }
        },
        OrderStatus: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: ["Pending", "Preparing", "Out for Delivery", "Delivered", "Cancelled"],
              example: "Preparing"
            }
          }
        },
        FoodItem: {
          type: "object",
          required: ["category_id", "item_name", "price"],
          properties: {
            category_id: { type: "integer", example: 1 },
            item_name: { type: "string", example: "Zinger Burger" },
            description: { type: "string", example: "Crispy chicken burger" },
            price: { type: "number", example: 550 },
            image: { type: "string", example: "burger.jpg" },
            availability: { type: "boolean", example: true }
          }
        },
        Admin: {
          type: "object",
          required: ["full_name", "email", "password"],
          properties: {
            full_name: { type: "string", example: "New Admin" },
            email: { type: "string", example: "newadmin@forkly.com" },
            password: { type: "string", example: "Password123" }
          }
        },
        Category: {
          type: "object",
          required: ["category_name"],
          properties: {
            category_name: { type: "string", example: "Burgers" },
            description: { type: "string", example: "Delicious burgers" }
          }
        }
      }
    },
    paths: {
      "/api/health": {
        get: {
          tags: ["System"],
          summary: "Check server and database health",
          responses: {
            200: {
              description: "Server and database are working",
              content: {
                "application/json": {
                  example: { ok: true, database: "food_ordering" }
                }
              }
            },
            500: { description: "Server error" }
          }
        }
      },
      "/api/me": {
        get: {
          tags: ["Authentication"],
          summary: "Get currently logged-in user",
          responses: {
            200: {
              description: "Current user information",
              content: {
                "application/json": {
                  example: {
                    user: {
                      id: 1,
                      name: "Ali Ahmed",
                      email: "ali@example.com",
                      role: "customer"
                    }
                  }
                }
              }
            }
          }
        }
      },
      "/api/signup": {
        post: {
          tags: ["Authentication"],
          summary: "Register a new customer",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Signup" }
              }
            }
          },
          responses: {
            200: { description: "Account created successfully" },
            400: { description: "Missing fields or invalid password" },
            409: { description: "Email already registered" }
          }
        }
      },
      "/api/login": {
        post: {
          tags: ["Authentication"],
          summary: "Login customer or admin",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Login" }
              }
            }
          },
          responses: {
            200: { description: "Login successful and session created" },
            400: { description: "Missing email or password" },
            401: { description: "Invalid credentials" }
          }
        }
      },
      "/api/logout": {
        post: {
          tags: ["Authentication"],
          summary: "Logout current user",
          responses: {
            200: { description: "Logged out successfully" }
          }
        }
      },
      "/api/categories": {
        get: {
          tags: ["Menu"],
          summary: "Get all food categories",
          responses: {
            200: { description: "List of food categories" }
          }
        }
      },
      "/api/menu": {
        get: {
          tags: ["Menu"],
          summary: "Get all available food items",
          responses: {
            200: { description: "List of available food items" }
          }
        }
      },
      "/api/menu/{id}": {
        get: {
          tags: ["Menu"],
          summary: "Get food item by ID",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          responses: {
            200: { description: "Food item found" },
            404: { description: "Food item not found" }
          }
        }
      },
      "/api/cart": {
        get: {
          tags: ["Cart"],
          summary: "View customer shopping cart",
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: "Cart items and delivery fee" },
            401: { description: "Login required" },
            403: { description: "Customer access only" }
          }
        },
        post: {
          tags: ["Cart"],
          summary: "Add food item to cart",
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CartItem" }
              }
            }
          },
          responses: {
            200: { description: "Item added to cart" },
            401: { description: "Login required" },
            403: { description: "Customer access only" },
            404: { description: "Food item unavailable" }
          }
        }
      },
      "/api/cart/{id}": {
        patch: {
          tags: ["Cart"],
          summary: "Update cart item quantity or remove it with quantity zero",
          security: [{ sessionAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    quantity: { type: "integer", example: 3 }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: "Cart updated" },
            401: { description: "Login required" },
            403: { description: "Customer access only" },
            404: { description: "Cart not found" }
          }
        },
        delete: {
          tags: ["Cart"],
          summary: "Remove item from cart",
          security: [{ sessionAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          responses: {
            200: { description: "Item removed" },
            401: { description: "Login required" },
            403: { description: "Customer access only" }
          }
        }
      },
      "/api/orders": {
        get: {
          tags: ["Orders"],
          summary: "Get logged-in customer's orders",
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: "Customer order history" },
            401: { description: "Login required" },
            403: { description: "Customer access only" }
          }
        },
        post: {
          tags: ["Orders"],
          summary: "Place a new order from cart",
          security: [{ sessionAuth: [] }],
          requestBody: {
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Order" }
              }
            }
          },
          responses: {
            200: { description: "Order placed successfully" },
            400: { description: "Empty cart or missing address" },
            401: { description: "Login required" },
            403: { description: "Customer access only" }
          }
        }
      },
      "/api/admin/create-admin": {
        post: {
          tags: ["Admin"],
          summary: "Create a new admin account",
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Admin" }
              }
            }
          },
          responses: {
            201: { description: "Admin created successfully" },
            400: { description: "Invalid input" },
            401: { description: "Login required" },
            403: { description: "Admin access only" },
            409: { description: "Email already registered" }
          }
        }
      },
      "/api/admin/summary": {
        get: {
          tags: ["Admin"],
          summary: "Get admin dashboard statistics",
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: "Orders, customers, foods and revenue statistics" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        }
      },
      "/api/admin/orders": {
        get: {
          tags: ["Admin"],
          summary: "Get all customer orders",
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: "All orders with customer and item details" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        }
      },
      "/api/admin/orders/{id}": {
        patch: {
          tags: ["Admin"],
          summary: "Update order status",
          security: [{ sessionAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OrderStatus" }
              }
            }
          },
          responses: {
            200: { description: "Order status updated" },
            400: { description: "Invalid order status" },
            401: { description: "Login required" },
            403: { description: "Admin access only" },
            404: { description: "Order not found" }
          }
        }
      },
      "/api/admin/menu": {
        get: {
          tags: ["Admin"],
          summary: "Get all menu items including unavailable items",
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: "Complete menu list" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        },
        post: {
          tags: ["Admin"],
          summary: "Add a new food item",
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FoodItem" }
              }
            }
          },
          responses: {
            200: { description: "Food item added" },
            400: { description: "Required fields missing" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        }
      },
      "/api/admin/menu/{id}": {
        put: {
          tags: ["Admin"],
          summary: "Update existing food item",
          security: [{ sessionAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FoodItem" }
              }
            }
          },
          responses: {
            200: { description: "Food item updated" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        },
        delete: {
          tags: ["Admin"],
          summary: "Mark food item unavailable",
          security: [{ sessionAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "integer" }
            }
          ],
          responses: {
            200: { description: "Food item marked unavailable" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        }
      },
      "/api/admin/categories": {
        post: {
          tags: ["Admin"],
          summary: "Add a new food category",
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Category" }
              }
            }
          },
          responses: {
            200: { description: "Category added successfully" },
            400: { description: "Category name required" },
            401: { description: "Login required" },
            403: { description: "Admin access only" }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// ================= END SWAGGER CONFIGURATION =================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || "forkly-development-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 8 }
}));

app.use(express.static(path.join(__dirname, "public")));

// Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const requireAuth = (req,res,next) => req.session.user ? next() : res.status(401).json({error:"Please log in first."});
const requireAdmin = (req,res,next) => req.session.user?.role === "admin" ? next() : res.status(403).json({error:"Admin access only."});
const requireCustomer = (req,res,next) => req.session.user?.role === "customer" ? next() : res.status(403).json({error:"Customer access only."});

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@forkly.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const name = process.env.ADMIN_NAME || "Forkly Admin";
  const [rows] = await db.query("SELECT user_id FROM users WHERE email = ?", [email]);
  if (!rows.length) {
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (full_name,email,password,phone,address,role) VALUES (?,?,?,?,?,?)",
      [name,email,hash,"03000000000","Forkly Restaurant","admin"]
    );
    console.log(`Default admin created: ${email} / ${password}`);
  } else {
    await db.query("UPDATE users SET role='admin' WHERE email=?", [email]);
  }
}

app.get("/api/health", asyncRoute(async (req,res) => {
  await db.query("SELECT 1");
  res.json({ok:true,database:process.env.DB_NAME || "food_ordering"});
}));

app.get("/api/me", (req,res) => res.json({user:req.session.user || null}));

app.post("/api/signup", asyncRoute(async (req,res) => {
  const {full_name,email,password,phone,address} = req.body;
  if (!full_name || !email || !password || !phone || !address) return res.status(400).json({error:"Please fill all fields."});
  if (password.length < 8) return res.status(400).json({error:"Password must contain at least 8 characters."});
  const [existing] = await db.query("SELECT user_id FROM users WHERE email = ?", [email.trim().toLowerCase()]);
  if (existing.length) return res.status(409).json({error:"This email is already registered."});
  const hash = await bcrypt.hash(password,10);
  const [result] = await db.query(
    "INSERT INTO users (full_name,email,password,phone,address,role) VALUES (?,?,?,?,?,'customer')",
    [full_name.trim(),email.trim().toLowerCase(),hash,phone.trim(),address.trim()]
  );
  req.session.user = {id:result.insertId,name:full_name.trim(),email:email.trim().toLowerCase(),role:"customer",phone,address};
  res.json({message:"Account created successfully.",user:req.session.user});
}));

// LOGIN ROUTE
app.post("/api/login", asyncRoute(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            error: "Please enter email and password."
        });
    }

    const [rows] = await db.query(
        "SELECT * FROM users WHERE email = ?",
        [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
        return res.status(401).json({
            error: "Invalid email or password."
        });
    }

    const user = rows[0];

    const passwordMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!passwordMatch) {
        return res.status(401).json({
            error: "Invalid email or password."
        });
    }

    req.session.user = {
        id: user.user_id,
        name: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address
    };

    res.json({
        message: "Login successful!",
        user: req.session.user,
        redirect: user.role === "admin"
            ? "/admin.html"
            : "/menu.html"
    });
}));


app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                error: "Logout failed."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logged out successfully.",
            redirect: "/login.html"
        });
    });
});

app.get("/api/categories", asyncRoute(async (req,res) => {
  const [rows] = await db.query("SELECT category_id,category_name,description FROM categories ORDER BY category_name");
  res.json(rows);
}));

app.get("/api/menu", asyncRoute(async (req,res) => {
  const [rows] = await db.query(`
    SELECT m.item_id,m.category_id,m.item_name,m.description,m.price,m.image,m.availability,
           c.category_name
    FROM menu_items m LEFT JOIN categories c ON c.category_id=m.category_id
    WHERE m.availability = 1 ORDER BY m.item_id DESC`);
  res.json(rows);
}));

app.get("/api/menu/:id", asyncRoute(async (req,res) => {
  const [rows] = await db.query(`
    SELECT m.item_id,m.category_id,m.item_name,m.description,m.price,m.image,m.availability,
           c.category_name
    FROM menu_items m LEFT JOIN categories c ON c.category_id=m.category_id
    WHERE m.item_id=? AND m.availability=1`,[req.params.id]);
  if (!rows.length) return res.status(404).json({error:"Food item not found."});
  res.json(rows[0]);
}));

async function getOrCreateCart(userId, conn=db) {
  const [carts] = await conn.query("SELECT cart_id FROM cart WHERE user_id=? ORDER BY cart_id DESC LIMIT 1",[userId]);
  if (carts.length) return carts[0].cart_id;
  const [r] = await conn.query("INSERT INTO cart (user_id) VALUES (?)",[userId]);
  return r.insertId;
}

app.get("/api/cart", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const cartId = await getOrCreateCart(req.session.user.id);
  const [items] = await db.query(`
    SELECT ci.cart_item_id,ci.quantity,m.item_id,m.item_name,m.price,m.image,
           (ci.quantity*m.price) AS line_total
    FROM cart_items ci JOIN menu_items m ON m.item_id=ci.item_id
    WHERE ci.cart_id=? ORDER BY ci.cart_item_id DESC`,[cartId]);
  res.json({items,deliveryFee:DELIVERY_FEE});
}));

app.post("/api/cart", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const itemId=Number(req.body.item_id), quantity=Math.max(1,Number(req.body.quantity)||1);
  const [food]=await db.query("SELECT item_id FROM menu_items WHERE item_id=? AND availability=1",[itemId]);
  if (!food.length) return res.status(404).json({error:"This food is unavailable."});
  const cartId=await getOrCreateCart(req.session.user.id);
  const [found]=await db.query("SELECT cart_item_id,quantity FROM cart_items WHERE cart_id=? AND item_id=?",[cartId,itemId]);
  if(found.length) await db.query("UPDATE cart_items SET quantity=quantity+? WHERE cart_item_id=?",[quantity,found[0].cart_item_id]);
  else await db.query("INSERT INTO cart_items (cart_id,item_id,quantity) VALUES (?,?,?)",[cartId,itemId,quantity]);
  res.json({message:"Added to cart."});
}));

app.patch("/api/cart/:id", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const quantity=Number(req.body.quantity);
  const [cart]=await db.query("SELECT cart_id FROM cart WHERE user_id=? ORDER BY cart_id DESC LIMIT 1",[req.session.user.id]);
  if(!cart.length) return res.status(404).json({error:"Cart not found."});
  if(quantity<=0) await db.query("DELETE FROM cart_items WHERE cart_item_id=? AND cart_id=?",[req.params.id,cart[0].cart_id]);
  else await db.query("UPDATE cart_items SET quantity=? WHERE cart_item_id=? AND cart_id=?",[quantity,req.params.id,cart[0].cart_id]);
  res.json({message:"Cart updated."});
}));

app.delete("/api/cart/:id", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const [cart]=await db.query("SELECT cart_id FROM cart WHERE user_id=? ORDER BY cart_id DESC LIMIT 1",[req.session.user.id]);
  if(cart.length) await db.query("DELETE FROM cart_items WHERE cart_item_id=? AND cart_id=?",[req.params.id,cart[0].cart_id]);
  res.json({message:"Item removed."});
}));

app.post("/api/orders", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const address=(req.body.delivery_address || req.session.user.address || "").trim();
  if(!address) return res.status(400).json({error:"Delivery address is required."});
  const conn=await db.getConnection();
  try {
    await conn.beginTransaction();
    const cartId=await getOrCreateCart(req.session.user.id,conn);
    const [items]=await conn.query(`
      SELECT ci.item_id,ci.quantity,m.price,m.availability
      FROM cart_items ci JOIN menu_items m ON m.item_id=ci.item_id
      WHERE ci.cart_id=? FOR UPDATE`,[cartId]);
    if(!items.length) { await conn.rollback(); return res.status(400).json({error:"Your cart is empty."}); }
    if(items.some(x=>!x.availability)) { await conn.rollback(); return res.status(400).json({error:"One or more items are unavailable. Refresh your cart."}); }
    const subtotal=items.reduce((sum,x)=>sum+Number(x.price)*x.quantity,0);
    const total=subtotal+DELIVERY_FEE;
    const [order]=await conn.query(
      "INSERT INTO orders (user_id,total_amount,delivery_address,payment_method,order_status) VALUES (?,?,?,'Cash on Delivery','Pending')",
      [req.session.user.id,total,address]
    );
    for(const item of items) await conn.query(
      "INSERT INTO order_items (order_id,item_id,quantity,price) VALUES (?,?,?,?)",
      [order.insertId,item.item_id,item.quantity,item.price]
    );
    await conn.query("DELETE FROM cart_items WHERE cart_id=?",[cartId]);
    await conn.commit();
    res.json({message:"Order placed successfully.",orderId:order.insertId});
  } catch(e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}));

app.get("/api/orders", requireAuth, requireCustomer, asyncRoute(async (req,res) => {
  const [orders]=await db.query("SELECT * FROM orders WHERE user_id=? ORDER BY order_date DESC,order_id DESC",[req.session.user.id]);
  for(const o of orders) {
    const [items]=await db.query(`
      SELECT oi.quantity,oi.price,m.item_name,m.image
      FROM order_items oi JOIN menu_items m ON m.item_id=oi.item_id WHERE oi.order_id=?`,[o.order_id]);
    o.items=items;
  }
  res.json(orders);
}));

// CREATE NEW ADMIN
app.post("/api/admin/create-admin", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
        return res.status(400).json({
            error: "Please fill all fields."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            error: "Password must contain at least 8 characters."
        });
    }

    const name = full_name.trim();
    const adminEmail = email.trim().toLowerCase();

    const [existing] = await db.query(
        "SELECT user_id FROM users WHERE email = ?",
        [adminEmail]
    );

    if (existing.length > 0) {
        return res.status(409).json({
            error: "This email is already registered."
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
        `INSERT INTO users
        (full_name, email, password, phone, address, role)
        VALUES (?, ?, ?, ?, ?, 'admin')`,
        [name, adminEmail, hashedPassword, "", ""]
    );

    res.status(201).json({
        message: "New admin created successfully!"
    });
}));

// Admin APIs
app.get("/api/admin/summary",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const [[orders]]=await db.query("SELECT COUNT(*) AS count FROM orders");
  const [[customers]]=await db.query("SELECT COUNT(*) AS count FROM users WHERE role='customer'");
  const [[foods]]=await db.query("SELECT COUNT(*) AS count FROM menu_items");
  const [[revenue]]=await db.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE order_status <> 'Cancelled'");
  res.json({orders:orders.count,customers:customers.count,foods:foods.count,revenue:Number(revenue.total)});
}));

app.get("/api/admin/orders",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const [rows]=await db.query(`
    SELECT o.order_id,o.total_amount,o.delivery_address,o.payment_method,o.order_status,o.order_date,
           u.full_name,u.phone,u.email
    FROM orders o JOIN users u ON u.user_id=o.user_id ORDER BY o.order_date DESC,o.order_id DESC`);
  for(const o of rows) {
    const [items]=await db.query(`SELECT oi.quantity,oi.price,m.item_name FROM order_items oi JOIN menu_items m ON m.item_id=oi.item_id WHERE oi.order_id=?`,[o.order_id]);
    o.items=items;
  }
  res.json(rows);
}));

app.patch("/api/admin/orders/:id",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const allowed=["Pending","Preparing","Out for Delivery","Delivered","Cancelled"];
  if(!allowed.includes(req.body.status)) return res.status(400).json({error:"Invalid order status."});
  const [r]=await db.query("UPDATE orders SET order_status=? WHERE order_id=?",[req.body.status,req.params.id]);
  if(!r.affectedRows) return res.status(404).json({error:"Order not found."});
  res.json({message:"Order status updated."});
}));

app.get("/api/admin/menu",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const [rows]=await db.query(`SELECT m.*,c.category_name FROM menu_items m LEFT JOIN categories c ON c.category_id=m.category_id ORDER BY m.item_id DESC`);
  res.json(rows);
}));

app.post("/api/admin/menu",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const {category_id,item_name,description,price,image}=req.body;
  if(!category_id||!item_name||!price) return res.status(400).json({error:"Category, food name and price are required."});
  const [r]=await db.query("INSERT INTO menu_items (category_id,item_name,description,price,image,availability) VALUES (?,?,?,?,?,1)",[category_id,item_name,description||"",Number(price),image||""]);
  res.json({message:"Food item added.",itemId:r.insertId});
}));

app.put("/api/admin/menu/:id",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const {category_id,item_name,description,price,image,availability}=req.body;
  await db.query("UPDATE menu_items SET category_id=?,item_name=?,description=?,price=?,image=?,availability=? WHERE item_id=?",
    [category_id,item_name,description||"",Number(price),image||"",availability?1:0,req.params.id]);
  res.json({message:"Food item updated."});
}));

app.delete("/api/admin/menu/:id",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  // Keep historical order records intact; mark item unavailable instead of deleting.
  await db.query("UPDATE menu_items SET availability=0 WHERE item_id=?",[req.params.id]);
  res.json({message:"Food item marked unavailable."});
}));

app.post("/api/admin/categories",requireAuth,requireAdmin,asyncRoute(async(req,res)=>{
  const {category_name,description}=req.body;
  if(!category_name) return res.status(400).json({error:"Category name is required."});
  const [r]=await db.query("INSERT INTO categories (category_name,description) VALUES (?,?)",[category_name,description||""]);
  res.json({message:"Category added.",categoryId:r.insertId});
}));

app.use("/api",(err,req,res,next)=>{
  console.error(err);
  res.status(500).json({error:err.code==="ER_NO_SUCH_TABLE"||err.code==="ER_BAD_FIELD_ERROR"
    ? "Database table/column mismatch. Check that your existing tables use the Forkly schema."
    : "Server error: "+err.message});
});

app.get("/",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));

(async()=>{
  try {
    await db.query("SELECT 1");
    console.log("MySQL connected to database:",process.env.DB_NAME || "food_ordering");
    await ensureAdmin();
    app.listen(PORT,()=>console.log(`Forkly is running at http://localhost:${PORT}`));
  } catch(err) {
    console.error("Could not start Forkly. Check MySQL service, database name and credentials.");
    console.error(err.message);
    process.exit(1);
  }
})();
