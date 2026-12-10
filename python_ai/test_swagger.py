from flask import Flask, request, jsonify
from flask_cors import CORS
from flasgger import Swagger

app = Flask(__name__)
CORS(app)
Swagger(app)

@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Test NLP Analyze Endpoint
    ---
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            title: {type: string, example: "Great battery life"}
            content: {type: string, example: "Battery lasts all day, love the UI"}
            companyName: {type: string, example: "Nothing"}
            productKeyword: {type: string, example: "Phone 3"}
            productDescription: {type: string, example: "budget flagship smartphone"}
    responses:
      200:
        description: NLP analysis output
    """
    data = request.get_json() or {}
    # Custom test response (apne NLP logic se replace kar sakte hain)
    return jsonify({
        "isRelevant": True,
        "sentimentScore": 3,
        "sentimentLabel": "Positive",
        "derivedRating": 4.2,
        "feedbackCategory": "Praise",
        "aspects": ["battery", "ui"],
        "receivedTitle": data.get("title")
    })

if __name__ == '__main__':
    app.run(port=8000, debug=True)