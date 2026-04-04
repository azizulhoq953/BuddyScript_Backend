import express, { Request, Response } from "express";
import cors from "cors";
import { StatusCodes } from "http-status-codes";
import { Morgan } from "./shared/morgan";
import router from '../src/app/routes';
import globalErrorHandler from './app/middlewares/globalErrorHandler';
import { requestLogger } from "./shared/response.time.logger";
const app = express();
//debug
app.use(requestLogger());
// morgan
// app.use(Morgan.successHandler);
// app.use(Morgan.errorHandler);


// stripe webhook 
// app.use(
//     '/api/stripe/webhook',
//     express.raw({ type: 'application/json' }),
//     handleStripeWebhook
// );


//body parser
// app.use(cors());
app.use(cors({
    origin: '*'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//file retrieve
app.use(express.static('uploads'));

//router
app.use('/api/v1', router);

// Health check basically used for deployed purposes i used render and render server goes to sleep after 15 minutes of inactivity so to prevent that i am pinging this endpoint every 5 minutes using cron job and it keeps the server warm and prevent cold start
app.get("/health", (req: Request, res: Response) => {
    res.status(StatusCodes.OK).json({
        success: true,
        message: "Server is running",
        timestamp: new Date().toISOString()
    });
});

app.get("/", (req: Request, res: Response) => {
    res.send("Hey Welcome to the server World. How can I assist you");
})

//global error handle
app.use(globalErrorHandler);

// handle not found route
app.use((req: Request, res: Response) => {
    res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: "Not Found",
        errorMessages: [
            {
                path: req.originalUrl,
                message: "API DOESN'T EXIST"
            }
        ]
    })
});

export default app;