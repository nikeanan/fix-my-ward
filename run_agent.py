import asyncio
import sys
import re
from dotenv import load_dotenv
from google.adk.runners import InMemoryRunner
from agent import root_agent

load_dotenv()

async def main():
    if len(sys.argv) < 3:
        print("Usage: python run_agent.py <department> <category> [title] [description] [latitude] [longitude] [customCity]")
        sys.exit(1)
        
    department = sys.argv[1]
    category = sys.argv[2]
    title = sys.argv[3] if len(sys.argv) > 3 else ""
    description = sys.argv[4] if len(sys.argv) > 4 else ""
    latitude = sys.argv[5] if len(sys.argv) > 5 else ""
    longitude = sys.argv[6] if len(sys.argv) > 6 else ""
    custom_city = sys.argv[7] if len(sys.argv) > 7 else ""
    
    prompt = f"Target Department: {department}\nCivic Category: {category}"
    if custom_city:
        prompt += f"\nCustom City: {custom_city}"
    if title or description or latitude or longitude:
        prompt += "\n\nSpecific Issue Context:"
        if title:
            prompt += f"\nTitle: {title}"
        if description:
            prompt += f"\nDescription: {description}"
        if latitude and longitude:
            prompt += f"\nCoordinates: Latitude {latitude}, Longitude {longitude}"
    
    runner = InMemoryRunner(agent=root_agent)
    
    # Run with robust retry logic for API stability
    max_retries = 3
    delay = 2.0
    response = None
    
    try:
        for attempt in range(1, max_retries + 1):
            try:
                response = await runner.run_debug(prompt, quiet=True)
                break
            except Exception as e:
                sys.stderr.write(f"[Retry] Attempt {attempt} failed: {str(e)}\n")
                if attempt == max_retries:
                    raise e
                await asyncio.sleep(delay)
                delay *= 2.0
                
        # Extract response text
        final_text = ""
        if response:
            for event in reversed(response):
                if event.content and event.content.parts:
                    for part in event.content.parts:
                        if part.text:
                            final_text = part.text
                            break
                    if final_text:
                        break
        print(final_text)
    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg or "quota" in error_msg.lower():
            # Extract retry delay if present in exception message
            retry_match = re.search(r'retry in ([0-9.]+)\s*s', error_msg, re.IGNORECASE)
            if retry_match:
                try:
                    seconds = int(float(retry_match.group(1)))
                    print(f"Error: The AI Agent rate limit has been exceeded. Please wait {seconds} seconds and try again.")
                except:
                    print("Error: The AI Agent rate limit has been exceeded. Please wait 30 seconds and try again.")
            else:
                print("Error: The AI Agent rate limit has been exceeded. Please wait 30 seconds and try again.")
        elif "503" in error_msg or "unavailable" in error_msg.lower():
            print("Error: The Gemini API is currently experiencing high demand (503 Service Unavailable). Please try again shortly.")
        else:
            print(f"Error: Failed to execute AI Agent: {error_msg}")
        sys.exit(0)

if __name__ == "__main__":
    asyncio.run(main())
