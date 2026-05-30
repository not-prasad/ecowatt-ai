const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// @desc    Generate PDF bill
// @route   POST /api/predictions/generate-bill
// @access  Private
exports.generateBillPDF = async (req, res) => {
  try {
    const { prediction } = req.body;
    const user = req.user;

    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=electricity-bill-${Date.now()}.pdf`);

    // Pipe PDF to response
    doc.pipe(res);

    // Add content
    doc.fontSize(20).text('Electricity Bill Prediction', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12);
    doc.text(`Customer Name: ${user.name}`);
    doc.text(`Email: ${user.email}`);
    if (user.address) doc.text(`Address: ${user.address}`);
    doc.moveDown();

    doc.fontSize(16).text('Prediction Details', { underline: true });
    doc.moveDown();
    
    doc.fontSize(12);
    doc.text(`Predicted Amount: ₹${prediction.predictedAmount?.toFixed(2) || '0.00'}`);
    if (prediction.predictedConsumption) {
      doc.text(`Predicted Consumption: ${prediction.predictedConsumption.toFixed(2)} kWh`);
    }
    if (prediction.confidence) {
      doc.text(`Confidence Level: ${prediction.confidence.toFixed(0)}%`);
    }
    if (prediction.modelUsed) {
      doc.text(`Model Used: ${prediction.modelUsed}`);
    }
    doc.moveDown();

    doc.fontSize(12);
    doc.text(`Generated on: ${new Date().toLocaleString()}`);
    doc.moveDown();

    doc.fontSize(10).text('This is a predicted bill based on machine learning analysis.', {
      align: 'center',
      color: '#666666'
    });

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate PDF'
    });
  }
};

// @desc    Download and send bill via email (combined endpoint)
// @route   POST /api/predictions/download-and-email-bill
// @access  Private
exports.downloadAndEmailBill = async (req, res) => {
  try {
    const { prediction } = req.body;
    const user = req.user; // User from database (includes email)

    if (!user.email) {
      return res.status(400).json({
        success: false,
        message: 'User email not found in database. Please update your profile.'
      });
    }

    // Import nodemailer
    const nodemailer = require('nodemailer');

    // Validate email configuration
    if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your-email@gmail.com') {
      return res.status(500).json({
        success: false,
        message: 'Email configuration error: EMAIL_USER is not set or still has placeholder value. Please update server/.env with your actual Gmail address.'
      });
    }

    if (!process.env.EMAIL_PASSWORD || process.env.EMAIL_PASSWORD === 'your-app-password') {
      return res.status(500).json({
        success: false,
        message: 'Email configuration error: EMAIL_PASSWORD is not set or still has placeholder value. Please generate a Gmail App Password and update server/.env'
      });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    // Generate PDF buffer
    const PDFDocument = require('pdfkit');
    const pdfBuffer = await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];
      
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Add content
      doc.fontSize(20).text('Electricity Bill Prediction', { align: 'center' });
      doc.moveDown();
      
      doc.fontSize(12);
      doc.text(`Customer Name: ${user.name}`);
      doc.text(`Email: ${user.email}`);
      if (user.address) doc.text(`Address: ${user.address}`);
      doc.moveDown();

      doc.fontSize(16).text('Prediction Details', { underline: true });
      doc.moveDown();
      
      doc.fontSize(12);
      doc.text(`Predicted Amount: ₹${prediction.predictedAmount?.toFixed(2) || '0.00'}`);
      if (prediction.predictedConsumption) {
        doc.text(`Predicted Consumption: ${prediction.predictedConsumption.toFixed(2)} kWh`);
      }
      if (prediction.confidence) {
        doc.text(`Confidence Level: ${prediction.confidence.toFixed(0)}%`);
      }
      if (prediction.modelUsed) {
        doc.text(`Model Used: ${prediction.modelUsed}`);
      }
      doc.moveDown();

      doc.fontSize(12);
      doc.text(`Generated on: ${new Date().toLocaleString()}`);
      doc.moveDown();

      doc.fontSize(10).text('This is a predicted bill based on machine learning analysis.', {
        align: 'center',
        color: '#666666'
      });

      doc.end();
    });

    // Send email with PDF attachment
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email, // Use email from database
      subject: 'Your Electricity Bill Prediction',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Electricity Bill Prediction</h2>
          <p>Dear ${user.name},</p>
          <p>Your electricity bill prediction is ready. Please find the detailed bill attached as PDF.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #1f2937;">Prediction Details</h3>
            <p><strong>Predicted Amount:</strong> ₹${prediction.predictedAmount?.toFixed(2) || '0.00'}</p>
            ${prediction.predictedConsumption ? `<p><strong>Predicted Consumption:</strong> ${prediction.predictedConsumption.toFixed(2)} kWh</p>` : ''}
            ${prediction.confidence ? `<p><strong>Confidence Level:</strong> ${prediction.confidence.toFixed(0)}%</p>` : ''}
            ${prediction.modelUsed ? `<p><strong>Model Used:</strong> ${prediction.modelUsed}</p>` : ''}
          </div>
          <p>This prediction is based on machine learning analysis of your usage patterns.</p>
          <p>Thank you for using our service!</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          <p style="color: #6b7280; font-size: 12px;">
            Generated on ${new Date().toLocaleString()}
          </p>
        </div>
      `,
      attachments: [{
        filename: `electricity-bill-prediction-${new Date().toISOString().split('T')[0]}.pdf`,
        content: pdfBuffer
      }]
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: `Bill sent to ${user.email} successfully`
    });
  } catch (error) {
    console.error('Email error:', error);
    
    // Better error messages for common Gmail issues
    let errorMessage = 'Failed to send email';
    
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      errorMessage = 'Gmail authentication failed. Please check your email configuration:\n' +
        '1. Make sure you\'re using an App Password (not your regular Gmail password)\n' +
        '2. Enable 2-Step Verification in your Google Account\n' +
        '3. Generate an App Password at: https://myaccount.google.com/apppasswords\n' +
        '4. Update EMAIL_PASSWORD in server/.env with the 16-character App Password';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Could not connect to email server. Please check your internet connection.';
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage
    });
  }
};

// @desc    Send bill via email
// @route   POST /api/predictions/send-bill-email
// @access  Private
exports.sendBillEmail = async (req, res) => {
  try {
    const { prediction, email, includeAttachment } = req.body;
    const user = req.user;

    // Import nodemailer
    const nodemailer = require('nodemailer');

    // Validate email configuration
    if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your-email@gmail.com') {
      return res.status(500).json({
        success: false,
        message: 'Email configuration error: EMAIL_USER is not set or still has placeholder value. Please update server/.env with your actual Gmail address.'
      });
    }

    if (!process.env.EMAIL_PASSWORD || process.env.EMAIL_PASSWORD === 'your-app-password') {
      return res.status(500).json({
        success: false,
        message: 'Email configuration error: EMAIL_PASSWORD is not set or still has placeholder value. Please generate a Gmail App Password and update server/.env'
      });
    }

    // Create transporter (using Gmail as example - configure in .env)
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    // Generate PDF if attachment is requested
    let attachments = [];
    if (includeAttachment) {
      const PDFDocument = require('pdfkit');
      const pdfBuffer = await new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];
        
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', reject);

        // Add content
        doc.fontSize(20).text('Electricity Bill Prediction', { align: 'center' });
        doc.moveDown();
        
        doc.fontSize(12);
        doc.text(`Customer Name: ${user.name}`);
        doc.text(`Email: ${user.email}`);
        if (user.address) doc.text(`Address: ${user.address}`);
        doc.moveDown();

        doc.fontSize(16).text('Prediction Details', { underline: true });
        doc.moveDown();
        
        doc.fontSize(12);
      doc.text(`Predicted Amount: ₹${prediction.predictedAmount?.toFixed(2) || '0.00'}`);
        if (prediction.predictedConsumption) {
          doc.text(`Predicted Consumption: ${prediction.predictedConsumption.toFixed(2)} kWh`);
        }
        if (prediction.confidence) {
          doc.text(`Confidence Level: ${prediction.confidence.toFixed(0)}%`);
        }
        if (prediction.modelUsed) {
          doc.text(`Model Used: ${prediction.modelUsed}`);
        }
        doc.moveDown();

        doc.fontSize(12);
        doc.text(`Generated on: ${new Date().toLocaleString()}`);
        doc.moveDown();

        doc.fontSize(10).text('This is a predicted bill based on machine learning analysis.', {
          align: 'center',
          color: '#666666'
        });

        doc.end();
      });

      attachments.push({
        filename: `electricity-bill-prediction-${new Date().toISOString().split('T')[0]}.pdf`,
        content: pdfBuffer
      });
    }

    // Email content
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email || user.email,
      subject: 'Your Electricity Bill Prediction',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Electricity Bill Prediction</h2>
          <p>Dear ${user.name},</p>
          <p>Your electricity bill prediction is ready. ${includeAttachment ? 'Please find the detailed bill attached.' : ''}</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #1f2937;">Prediction Details</h3>
            <p><strong>Predicted Amount:</strong> ₹${prediction.predictedAmount?.toFixed(2) || '0.00'}</p>
            ${prediction.predictedConsumption ? `<p><strong>Predicted Consumption:</strong> ${prediction.predictedConsumption.toFixed(2)} kWh</p>` : ''}
            ${prediction.confidence ? `<p><strong>Confidence Level:</strong> ${prediction.confidence.toFixed(0)}%</p>` : ''}
            ${prediction.modelUsed ? `<p><strong>Model Used:</strong> ${prediction.modelUsed}</p>` : ''}
          </div>
          <p>This prediction is based on machine learning analysis of your usage patterns.</p>
          <p>Thank you for using our service!</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          <p style="color: #6b7280; font-size: 12px;">
            Generated on ${new Date().toLocaleString()}
          </p>
        </div>
      `,
      attachments: attachments
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: 'Bill sent to email successfully'
    });
  } catch (error) {
    console.error('Email error:', error);
    
    // Better error messages for common Gmail issues
    let errorMessage = 'Failed to send email';
    
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      errorMessage = 'Gmail authentication failed. Please check your email configuration:\n' +
        '1. Make sure you\'re using an App Password (not your regular Gmail password)\n' +
        '2. Enable 2-Step Verification in your Google Account\n' +
        '3. Generate an App Password at: https://myaccount.google.com/apppasswords\n' +
        '4. Update EMAIL_PASSWORD in server/.env with the 16-character App Password';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Could not connect to email server. Please check your internet connection.';
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage
    });
  }
};

