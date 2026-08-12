const fs = require('fs');
const path = require('path');

const apiKey = 'sk_bb594eef5180d5b6f576415fdbe35a99c9c7a12581d9a2dc';
const voices = {
  dave: { id: 'CYw3kZ02Hs0563khs1Fj', text: "Hello! I'm Dave. I'll narrate your books with an engaging British accent." },
  daniel: { id: 'onwK4e9ZLuTAKqWW03F9', text: "Greetings! I am Daniel. I'll read your books with a warm, clear voice." },
  chris: { id: 'iP95p4xoKVk53GoZ742B', text: "Hey there! I'm Chris. I bring a relaxed tone to every single chapter." },
  rachel: { id: '21m00Tcm4TlvDq8ikWAM', text: "Hi there! I'm Rachel. I'll read your books with a calm, clear voice." },
  sarah: { id: 'EXAVITQu4vr4xnSDxMaL', text: "Hello! I'm Sarah. I provide a soft, warm, and approachable reading experience." }
};

const outputDir = path.join(process.cwd(), 'public', 'voices');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function pregenerate() {
  for (const [key, meta] of Object.entries(voices)) {
    const filePath = path.join(outputDir, `${key}.mp3`);
    if (fs.existsSync(filePath)) {
      console.log(key, 'already exists on disk');
      continue;
    }

    console.log('Fetching ElevenLabs audio for', key, '...');
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${meta.id}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': apiKey
        },
        body: JSON.stringify({
          text: meta.text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        })
      });

      if (!res.ok) {
        console.error('Failed for', key, res.status, await res.text());
        continue;
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(filePath, buffer);
      console.log('Successfully saved:', `${key}.mp3`, `(${buffer.length} bytes)`);
    } catch (e) {
      console.error('Error for', key, e.message);
    }
  }
}

pregenerate();
