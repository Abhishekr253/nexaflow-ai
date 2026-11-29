const mongoose = require('mongoose');

const connectDB = async () => {
    try{
        const connection = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`MongoDB Connected: ${connection.connection.host}`);

        console.log(`Database: ${connection.connection.name}`);
    }catch(error){
        console.log(`Mongodb connection failed: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;