const fetch = require('node-fetch');

// Administrator credentials
const adminUser = {
  name: "Administrator",
  email: "admin@chugtaimedical.com", 
  phone: "+923001234567",
  role: "ADMIN",
  password: "Admin123!",
  confirmPassword: "Admin123!",
  organizationId: "default-org"
};

async function createAdministrator() {
  try {
    console.log('Creating Administrator user...');
    console.log('Credentials:');
    console.log('Email:', adminUser.email);
    console.log('Password:', adminUser.password);
    console.log('Role:', adminUser.role);
    console.log('---');

    const response = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(adminUser)
    });

    const result = await response.json();
    
    if (response.ok && result.success) {
      console.log('✅ Administrator user created successfully!');
      console.log('User ID:', result.data.id);
      console.log('Name:', result.data.name);
      console.log('Email:', result.data.email);
      console.log('Role:', result.data.role);
      console.log('Active:', result.data.isActive);
      console.log('Created At:', result.data.createdAt);
      console.log('---');
      console.log('LOGIN CREDENTIALS:');
      console.log('Email: admin@chugtaimedical.com');
      console.log('Password: Admin123!');
    } else {
      console.log('❌ Failed to create administrator:', result.error || 'Unknown error');
      if (result.error && result.error.includes('already exists')) {
        console.log('Administrator user already exists!');
        console.log('LOGIN CREDENTIALS:');
        console.log('Email: admin@chugtaimedical.com');
        console.log('Password: Admin123!');
      }
    }
  } catch (error) {
    console.error('Error creating administrator:', error.message);
    console.log('Make sure the development server is running (npm run dev)');
  }
}

createAdministrator();
