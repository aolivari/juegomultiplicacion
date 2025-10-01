import { useState, useEffect, useCallback } from 'react'
import './App.css'

interface Asteroid {
  id: number
  x: number
  y: number
  size: number
  speed: number
}

interface Laser {
  id: number
  x: number
  y: number
}

interface MathProblem {
  num1: number
  num2: number
  answer: number
}

function App() {
  const [shipX, setShipX] = useState(400)
  const [asteroids, setAsteroids] = useState<Asteroid[]>([])
  const [lasers, setLasers] = useState<Laser[]>([])
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(1000000)
  const [gameOver, setGameOver] = useState(false)
  const [mathProblem, setMathProblem] = useState<MathProblem>({ num1: 0, num2: 0, answer: 0 })
  const [userAnswer, setUserAnswer] = useState('')
  const [canShoot, setCanShoot] = useState(false)
  const [level, setLevel] = useState(1)

  // Generar nuevo problema matemático
  const generateMathProblem = useCallback(() => {
    const num1 = Math.floor(Math.random() * 10) + 1  // 1 a 10
    const num2 = Math.floor(Math.random() * 10) + 1  // 1 a 10
    const answer = num1 * num2
    setMathProblem({ num1, num2, answer })
    setUserAnswer('')
    setCanShoot(false)
  }, [])

  // Verificar respuesta
  const checkAnswer = useCallback(() => {
    // Verificar que hay una respuesta válida
    if (!userAnswer || userAnswer.trim() === '') return
    
    const answer = parseInt(userAnswer)
    // Verificar que el número es válido
    if (isNaN(answer)) return
    
    if (answer === mathProblem.answer) {
      setCanShoot(true)
      setScore(prev => prev + 10)
      
      // Disparar automáticamente cuando la respuesta es correcta
      const newLaser: Laser = {
        id: Date.now(),
        x: shipX + 20,
        y: 550
      }
      setLasers(prev => [...prev, newLaser])
      generateMathProblem() // Nuevo problema después de disparar
    } else {
      setCanShoot(false)
    }
  }, [userAnswer, mathProblem.answer, shipX, generateMathProblem])

  // Generar asteroides
  const generateAsteroid = useCallback(() => {
    const newAsteroid: Asteroid = {
      id: Date.now(),
      x: Math.random() * 750,
      y: -50,
      size: 30 + Math.random() * 20,
      speed: 1 + Math.random() * 2 + (level * 0.5)
    }
    setAsteroids(prev => [...prev, newAsteroid])
  }, [level])

  // Movimiento de la nave con teclado
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameOver) return
      
      // Prevenir comportamiento por defecto para Enter
      if (e.key === 'Enter') {
        e.preventDefault()
        checkAnswer()
        return
      }
      
      switch(e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          setShipX(prev => Math.max(0, prev - 20))
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          setShipX(prev => Math.min(760, prev + 20))
          break
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [gameOver, checkAnswer])

  // Game loop
  useEffect(() => {
    if (gameOver) return

    const gameLoop = setInterval(() => {
      // Mover asteroides
      setAsteroids(prev => prev.map(asteroid => ({
        ...asteroid,
        y: asteroid.y + asteroid.speed
      })).filter(asteroid => {
        if (asteroid.y > 600) {
          setLives(prevLives => {
            const newLives = prevLives - 1
            if (newLives <= 0) {
              setGameOver(true)
            }
            return newLives
          })
          return false
        }
        return true
      }))

      // Mover láseres
      setLasers(prev => prev.map(laser => ({
        ...laser,
        y: laser.y - 10  // Velocidad aumentada de 5 a 10
      })).filter(laser => laser.y > 0))

      // Detectar colisiones
      setLasers(prevLasers => {
        const remainingLasers = [...prevLasers]
        
        setAsteroids(prevAsteroids => {
          return prevAsteroids.filter(asteroid => {
            const laserIndex = remainingLasers.findIndex(laser => 
              Math.abs(laser.x - asteroid.x) < asteroid.size/2 && 
              Math.abs(laser.y - asteroid.y) < asteroid.size/2
            )
            
            if (laserIndex !== -1) {
              remainingLasers.splice(laserIndex, 1)
              setScore(prev => prev + 50)
              return false
            }
            return true
          })
        })
        
        return remainingLasers
      })
    }, 50)

    return () => clearInterval(gameLoop)
  }, [gameOver])

  // Generar asteroides periódicamente
  useEffect(() => {
    if (gameOver) return

    const asteroidInterval = setInterval(() => {
      generateAsteroid()
    }, 2000 - (level * 100))

    return () => clearInterval(asteroidInterval)
  }, [generateAsteroid, gameOver, level])

  // Actualizar nivel
  useEffect(() => {
    setLevel(Math.floor(score / 500) + 1)
  }, [score])

  // Inicializar juego
  useEffect(() => {
    generateMathProblem()
  }, [generateMathProblem])

  // Reiniciar juego
  const restartGame = () => {
    setShipX(400)
    setAsteroids([])
    setLasers([])
    setScore(0)
    setLives(1000)
    setGameOver(false)
    setLevel(1)
    generateMathProblem()
  }

  return (
    <div className="game-container">
      <div className="game-header">
        <div className="score">Puntuación: {score}</div>
        <div className="lives">Vidas: {lives}</div>
        <div className="level">Nivel: {level}</div>
      </div>

      <div className="math-section">
        <h3>Resuelve para activar el láser:</h3>
        <div className="math-problem">
          {mathProblem.num1} × {mathProblem.num2} = 
          <input 
            type="number" 
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                checkAnswer()
              }
            }}
            className={canShoot ? 'correct' : ''}
            disabled={gameOver}
            placeholder="?"
            autoFocus
          />
          <button onClick={checkAnswer} disabled={gameOver}>
            Verificar
          </button>
        </div>
        <div className="laser-status">
          {canShoot ? '🟢 ¡LÁSER DISPARADO! Resuelve la siguiente' : '🔴 Resuelve correctamente para disparar'}
        </div>
      </div>

      <div className="game-area">
        {/* Nave */}
        <div 
          className="ship" 
          style={{ 
            left: shipX + 'px',
            bottom: '20px'
          }}
        >
          🚀
        </div>

        {/* Asteroides */}
        {asteroids.map(asteroid => (
          <div
            key={asteroid.id}
            className="asteroid"
            style={{
              left: asteroid.x + 'px',
              top: asteroid.y + 'px',
              width: asteroid.size + 'px',
              height: asteroid.size + 'px'
            }}
          >
            🪨
          </div>
        ))}

        {/* Láseres */}
        {lasers.map(laser => (
          <div
            key={laser.id}
            className="laser"
            style={{
              left: laser.x + 'px',
              top: laser.y + 'px'
            }}
          >
            |
          </div>
        ))}

        {gameOver && (
          <div className="game-over">
            <h2>¡Juego Terminado!</h2>
            <p>Puntuación final: {score}</p>
            <button onClick={restartGame}>Jugar de Nuevo</button>
          </div>
        )}
      </div>

      <div className="controls">
        <p>Controles: ← → o A/D para mover | ENTER para verificar y disparar automáticamente</p>
      </div>
    </div>
  )
}

export default App
