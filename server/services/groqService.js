const axios = require('axios');

/**
 * Groq AI Service Layer for EcoWatt AI
 * Handles API calls to Groq Cloud API with timeout protection and offline fallbacks.
 */
class GroqService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY || null;
    this.apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.modelName = 'llama-3.3-70b-versatile'; // Standard versatile model
  }

  /**
   * Helper to perform a robust API call to Groq
   */
  async callGroq(systemPrompt, userPrompt) {
    if (!this.apiKey) {
      console.warn("⚠️ Groq API key missing in .env. Skipping Groq call.");
      return null;
    }

    try {
      const response = await axios.post(
        this.apiUrl,
        {
          model: this.modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.6,
          max_tokens: 800
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 4000 // 4 seconds timeout protection
        }
      );

      return response.data?.choices?.[0]?.message?.content || null;
    } catch (error) {
      console.error("⚠️ Groq AI API error:", error.message);
      return null; // Gracefully return null to trigger standard fallback
    }
  }

  /**
   * Conversational Assistant: AI Energy Advisor
   */
  async generateAdvisorReply(userMessage, context) {
    const systemPrompt = `You are the EcoWatt AI Smart Energy Advisor, an expert virtual energy saving assistant.
Your goal is to help the user lower their electricity bills and optimize home energy usage.

User context:
- Name: ${context.name}
- Current real-time load: ${context.activePower} Watts
- Voltage: ${context.voltage} V (${context.voltage < 200 || context.voltage > 250 ? '⚠️ Fluctuating!' : 'Stable'})
- Active Smart Devices: ${context.activeAppliances.length > 0 ? context.activeAppliances.join(', ') : 'None'}
- Monthly Consumption Average: ${context.avgUsageKwh} kWh
- Local Utility Tariff Rate: ₹${context.tariffRate || 8.5} per kWh

Reply in a warm, encouraging, startup-quality consumer-friendly manner. 
Use Markdown lists for recommendations. Keep your answer highly helpful, actionable, and under 3 paragraphs. 
HINT: Remind them that they can turn off active heavy devices using the "Live Stream" controls in the navbar.`;

    const userPrompt = `The user asks: "${userMessage}"`;
    return await this.callGroq(systemPrompt, userPrompt);
  }

  /**
   * Upload Bill: Generates smart consumption insights
   */
  async generateBillInsights(billData) {
    const systemPrompt = `You are the EcoWatt AI Smart Bill Auditor.
Analyze this newly uploaded electricity bill and generate exactly 4 concise, action-oriented bullet points (insights) for the customer.
Focus on consumption trends, saving opportunities, and peak load optimization. Keep each insight under 12 words. Do not use generic greetings.`;

    const userPrompt = `Bill Data:
- Consumption Units: ${billData.consumption} kWh
- Bill Amount: ₹${billData.billAmount}
- Month: ${billData.month}/${billData.year}
- Tariff Category: ${billData.tariffCategory || 'LT-I Residential'}`;

    const content = await this.callGroq(systemPrompt, userPrompt);
    if (content) {
      // Split by newline and clean bullet points
      return content.split('\n')
        .map(line => line.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter(line => line.length > 5)
        .slice(0, 4);
    }
    return null;
  }

  /**
   * Extract Structured Bill Data from Raw OCR Text
   */
  async extractBillData(rawText) {
    const systemPrompt = `You are an expert AI data extractor. Your task is to extract structured electricity bill information from raw OCR text.
The bill is likely from an Indian provider (like MahaVitaran) and may be in Marathi or English.

CRITICAL MARATHI TRANSLATIONS TO AVOID MISTAKES:
- "देयक रक्कम रु" (or garbled OCR like "aq a $") = Bill Amount (Use this for billAmount)
- "सुरक्षा ठेव जमा (रु)" (or garbled OCR near it) = Security Deposit (DO NOT use this as the billAmount. E.g. if you see 1580 as Security Deposit, ignore it!)
- "चालु रिडींग" = Current Reading
- "मागील रिडींग" = Previous Reading
- "एकूण वापर" or "युनिट" = Consumption (in kWh)
- "ग्राहक क्रमांक" = Consumer Number

NOTE: If the OCR text is garbled (because it was scanned in English instead of Marathi), rely on the numbers. The bill amount is typically the final payable amount (e.g. 950.00), while security deposits are often higher rounded numbers (e.g. 1580.00). Do your best to logically assign the numbers.

Extract the following fields and return ONLY a valid JSON object (no markdown formatting, no backticks, no other text):
{
  "consumerName": string or null,
  "consumerNumber": string or null,
  "billingMonth": string (e.g., "May") or null,
  "billingYear": number (e.g., 2026) or null,
  "billingPeriod": string or null,
  "currentReading": number or null,
  "previousReading": number or null,
  "consumption": number or null (usually currentReading - previousReading),
  "billAmount": number or null,
  "dueDate": string (DD-MM-YYYY) or null,
  "tariffCategory": string or null,
  "meterNumber": string or null
}

If a field cannot be found or confidently inferred, set it to null. Ensure "consumption" and "billAmount" are numbers if found.`;

    const userPrompt = `Raw OCR Text:\n${rawText}`;
    
    try {
      const content = await this.callGroq(systemPrompt, userPrompt);
      if (content) {
        // Strip out any markdown json wrapping if the model ignores the prompt
        const cleanContent = content.replace(/^```json/i, '').replace(/```$/, '').trim();
        return JSON.parse(cleanContent);
      }
    } catch (err) {
      console.warn("⚠️ Failed to parse Groq extraction output:", err.message);
    }
    
    return null;
  }
}

module.exports = new GroqService();
